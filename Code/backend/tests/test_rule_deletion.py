import tempfile
import unittest
from pathlib import Path
from uuid import uuid4

from fastapi.testclient import TestClient

from backend.main import create_app

SAMPLE = (Path(__file__).resolve().parents[2] / "fixtures/rules/lab-inventory-downloads.yml").read_text(encoding="utf-8")


class RuleDeletionTests(unittest.TestCase):
    def setUp(self):
        folder = self.enterContext(tempfile.TemporaryDirectory())
        self.database = Path(folder) / "workspace.db"
        self.client = self.enterContext(TestClient(create_app(self.database, serve_frontend=False)))

    def import_sample(self):
        response = self.client.post("/api/rules", json={"filename": "inventory.yml", "yaml": SAMPLE})
        self.assertEqual(response.status_code, 201, response.text)
        return response.json()["rule"]

    def delete(self, *rules):
        return self.client.post("/api/rules/delete", json={
            "base_revisions": {rule["id"]: rule["revision"]["id"] for rule in rules},
        })

    def test_whole_library_deletion_checks_for_edits_and_new_rules(self):
        first = self.import_sample()
        root = f"/api/rules/{first['id']}"
        endpoint = "/api/rules/delete-all"
        snapshot = self.client.get(endpoint).json()
        self.assertEqual(snapshot["total"], 1)
        edit = self.client.post(root + "/revisions", json={
            "filename": first["filename"], "yaml": SAMPLE.replace("level: low", "level: high"),
            "base_revision_id": first["revision"]["id"],
        })
        self.assertEqual(edit.status_code, 201)
        still_one = self.client.get(endpoint).json()
        self.assertEqual(still_one["total"], 1)
        self.assertNotEqual(still_one["fingerprint"], snapshot["fingerprint"])
        self.assertEqual(self.client.post(endpoint, json={"fingerprint": snapshot["fingerprint"]}).status_code, 409)
        other = self.client.post("/api/rules", json={"filename": "extras.yml", "yaml": SAMPLE}).json()["rule"]
        self.assertEqual(self.client.put(root + "/star", json={"starred": True}).status_code, 200)
        self.assertEqual(self.client.post(endpoint, json={"fingerprint": still_one["fingerprint"]}).status_code, 409)
        confirmed = self.client.get(endpoint).json()
        self.assertEqual(confirmed["total"], 2)
        response = self.client.post(endpoint, json={"fingerprint": confirmed["fingerprint"]})
        self.assertEqual(response.status_code, 204)
        self.assertEqual(self.client.get("/api/rules").json()["counts"]["total"], 0)
        original = self.client.get(root + "/revisions/1").json()
        self.assertEqual((original["yaml"], original["starred"]), (SAMPLE, False))
        self.assertIsNotNone(original["deleted_at"])
        self.assertEqual(self.client.get(root + "/revisions").json()["total"], 2)
        self.assertIsNotNone(self.client.get(f"/api/rules/{other['id']}").json()["deleted_at"])

    def test_delete_hides_the_rule_and_keeps_its_history_and_derivation(self):
        rule = self.import_sample()
        url = f"/api/rules/{rule['id']}"
        self.assertEqual(self.client.put(url + "/star", json={"starred": True}).status_code, 200)
        copy = self.client.post(url + "/revisions/1/duplicate", json={"request_id": str(uuid4())})
        self.assertEqual(copy.status_code, 201)
        copied = copy.json()["rule"]

        before = self.client.get("/api/rules").json()
        self.assertEqual(before["counts"]["total"], 2)
        self.assertEqual(sum(day["count"] for day in before["activity"]), 2)
        deleted = self.delete(rule)
        self.assertEqual(deleted.status_code, 204)
        self.assertEqual(deleted.content, b"")
        timestamp = self.client.get(url).json()["deleted_at"]
        self.assertIsNotNone(timestamp)
        self.assertEqual(self.delete(rule).status_code, 204)

        with TestClient(create_app(self.database, serve_frontend=False)) as reopened:
            after = reopened.get("/api/rules").json()
            self.assertEqual(after["counts"]["eligible"], 1)
            self.assertEqual(sum(day["count"] for day in after["activity"]), 1)
            self.assertEqual([item["id"] for item in after["items"]], [copied["id"]])
            self.assertEqual(reopened.get("/api/rules", params={"q": "inventory.yml"}).json()["matches"], 0)
            self.assertEqual(reopened.get("/api/rules", params={"starred": True}).json()["matches"], 0)
            original = reopened.get(url + "/revisions/1").json()
            self.assertEqual(original["deleted_at"], timestamp)
            self.assertEqual(original["yaml"], rule["yaml"])
            self.assertEqual(original["sha256"], rule["sha256"])
            self.assertFalse(original["starred"])
            self.assertEqual(reopened.get(url + "/revisions").json()["total"], 1)
            copy_source = reopened.get(f"/api/rules/{copied['id']}").json()["derived_from"]
            self.assertEqual(copy_source["revision_id"], original["revision"]["id"])

    def test_reimport_restores_exact_lineage_and_reports_restoration_once(self):
        rule = self.import_sample()
        url = f"/api/rules/{rule['id']}"
        updated = self.client.post(url + "/revisions", json={
            "filename": "inventory.yml", "yaml": SAMPLE.replace("level: low", "level: high"),
            "base_revision_id": rule["revision"]["id"],
        })
        self.assertEqual(updated.status_code, 201)
        latest = updated.json()["rule"]
        self.assertEqual(self.delete(latest).status_code, 204)

        payload = {"filename": "inventory.yml", "yaml": SAMPLE}
        restored = self.client.post("/api/rules", json=payload)
        self.assertEqual(restored.status_code, 200)
        self.assertTrue(restored.json()["restored"])
        self.assertEqual(restored.json()["rule"], latest)
        self.assertFalse(self.client.post("/api/rules", json=payload).json()["restored"])
        self.assertEqual(self.client.get(url + "/revisions").json()["total"], 2)
        self.assertEqual(self.client.get("/api/rules").json()["counts"]["total"], 1)

    def test_delete_requires_current_revision_and_disables_writes_after_removal(self):
        rule = self.import_sample()
        url = f"/api/rules/{rule['id']}"
        other = self.client.post("/api/rules", json={"filename": "another.yml", "yaml": SAMPLE}).json()["rule"]
        update = {
            "filename": "inventory.yml", "yaml": SAMPLE.replace("level: low", "level: high"),
            "base_revision_id": rule["revision"]["id"],
        }
        saved = self.client.post(url + "/revisions", json=update)
        self.assertEqual(saved.status_code, 201)
        current = saved.json()["rule"]
        self.assertEqual(self.delete().status_code, 422)
        self.assertEqual(self.delete(other, rule).status_code, 409)
        self.assertIsNone(self.client.get(url).json()["deleted_at"])
        self.assertIsNone(self.client.get(f"/api/rules/{other['id']}").json()["deleted_at"])
        self.assertEqual(self.delete(current, other).status_code, 204)
        self.assertEqual(self.client.get("/api/rules").json()["counts"]["total"], 0)
        self.assertEqual(self.client.put(url + "/star", json={"starred": True}).status_code, 409)
        self.assertEqual(self.client.post(url + "/revisions", json=update).status_code, 409)
        self.assertEqual(self.client.post(url + "/revisions/1/duplicate", json={
            "request_id": str(uuid4()),
        }).status_code, 409)
        self.assertEqual(self.client.post("/api/rules/delete", json={
            "base_revisions": {str(uuid4()): current["revision"]["id"]},
        }).status_code, 404)
