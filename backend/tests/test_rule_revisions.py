import hashlib
import sqlite3
import tempfile
import unittest
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from uuid import uuid4

from fastapi.testclient import TestClient

from backend.main import create_app
from backend.models import RevisionInput
from backend.store import MIGRATION_DIR, RevisionConflict, RuleStore
from backend.validation import validate_rule

SAMPLE = (Path(__file__).resolve().parents[2] / "fixtures/rules/lab-inventory-downloads.yml").read_text(encoding="utf-8")


class StudioRevisionTests(unittest.TestCase):
    def setUp(self):
        folder = self.enterContext(tempfile.TemporaryDirectory())
        self.database = Path(folder) / "studio.db"
        self.client = self.enterContext(TestClient(create_app(self.database, serve_frontend=False)))

    def create(self, text=SAMPLE, **fields):
        return self.client.post("/api/rules/create", json={"filename": "lab.yml", "yaml": text, **fields})

    def edit(self, rule, text, **fields):
        return self.client.post(
            f"/api/rules/{rule['id']}/revisions",
            json={"filename": rule["filename"], "yaml": text, "base_revision_id": rule["revision"]["id"], **fields},
        )

    def test_editor_requires_valid_yaml_and_sigma_even_without_preview(self):
        for source, check in [
            ("title: [broken", "yaml_check"),
            (SAMPLE.replace("executable and downloads", "undefined"), "sigma_check"),
            (SAMPLE.replace("Lab Inventory From Downloads", " "), "sigma_check"),
        ]:
            with self.subTest(check=check):
                response = self.create(source)
                self.assertEqual(response.status_code, 422)
                self.assertEqual(response.json()["detail"]["validation"][check], "fail")
        current = self.create().json()["rule"]
        response = self.edit(current, "title: [broken")
        self.assertEqual(response.status_code, 422)
        result = self.client.get("/api/rules/" + current["id"]).json()
        self.assertEqual(result["yaml"], SAMPLE)
        self.assertEqual(result["revision"]["number"], 1)

    def test_outside_profile_rule_can_be_saved_with_its_diagnostics(self):
        response = self.create(SAMPLE.replace("process_creation", "file_event"))
        self.assertEqual(response.status_code, 201)
        validation = response.json()["rule"]["validation"]
        self.assertEqual((validation["status"], validation["sigma_check"]), ("excluded", "pass"))
        self.assertEqual(validation["diagnostics"][0]["code"], "logsource")

    def test_create_retry_keeps_identity_and_rejects_conflicting_payload(self):
        key = str(uuid4())
        first = self.create(request_id=key)
        retry = self.create(request_id=key)
        self.assertEqual((first.status_code, retry.status_code), (201, 200))
        self.assertEqual(retry.json()["rule"]["id"], first.json()["rule"]["id"])
        self.assertFalse(retry.json()["created"])
        conflict = self.create(SAMPLE.replace("level: low", "level: medium"), request_id=key)
        self.assertEqual(conflict.status_code, 409)
        self.assertEqual(self.client.get("/api/rules").json()["counts"]["total"], 1)

    def test_edit_creates_immutable_revisions_and_changes_current_search(self):
        original = self.create().json()["rule"]
        self.assertEqual(original["origin"], "authored")
        revised_yaml = SAMPLE.replace("Lab Inventory From Downloads", "Studio Revision Example").replace("level: low", "level: medium")
        result = self.edit(original, revised_yaml, filename="lab-revised.yml")
        self.assertEqual(result.status_code, 201)
        head = result.json()["rule"]
        self.assertEqual((head["id"], head["revision"]["number"]), (original["id"], 2))
        self.assertNotEqual(head["revision"]["id"], original["revision"]["id"])
        self.assertEqual(head["sha256"], hashlib.sha256(revised_yaml.encode("utf-8")).hexdigest())

        base = f"/api/rules/{original['id']}"
        history = self.client.get(base + "/revisions", params={"limit": 1}).json()
        self.assertEqual((history["total"], history["items"][0]["number"]), (2, 2))
        older = self.client.get(base + "/revisions", params={"limit": 1, "offset": 1}).json()["items"]
        self.assertEqual(older[0]["number"], 1)
        saved_before = self.client.get(base + "/revisions/1").json()
        self.assertEqual((saved_before["yaml"], saved_before["filename"]), (SAMPLE, "lab.yml"))
        self.assertEqual(self.client.get(base + "/revisions/2").json()["yaml"], revised_yaml)
        self.assertEqual(self.client.get(base + "/revisions/3").status_code, 404)
        self.assertEqual(self.client.get("/api/rules", params={"q": "studio revision"}).json()["matches"], 1)
        self.assertEqual(self.client.get("/api/rules", params={"q": "downloads"}).json()["matches"], 0)
        with TestClient(create_app(self.database, serve_frontend=False)) as reopened:
            self.assertEqual(reopened.get(base).json()["revision"]["number"], 2)

    def test_no_op_exact_retry_and_stale_save_have_explicit_outcomes(self):
        rule = self.create().json()["rule"]
        self.assertEqual(self.edit(rule, SAMPLE).status_code, 200)
        updated = SAMPLE.replace("level: low", "level: medium")
        self.assertEqual(self.edit(rule, updated).status_code, 201)
        retry = self.edit(rule, updated)
        self.assertEqual(retry.status_code, 200)
        self.assertFalse(retry.json()["created"])
        self.assertEqual(self.edit(rule, SAMPLE.replace("level: low", "level: high")).status_code, 409)
        self.assertEqual(self.client.get(f"/api/rules/{rule['id']}/revisions").json()["total"], 2)

    def test_imported_original_remains_deduplicated_after_editing(self):
        source = {"filename": "imported.yml", "yaml": SAMPLE}
        original = self.client.post("/api/rules", json=source).json()["rule"]
        new_yaml = SAMPLE.replace("level: low", "level: medium")
        self.assertEqual(self.edit(original, new_yaml, filename="new-local.yml").status_code, 201)
        duplicate = self.client.post("/api/rules", json=source).json()
        self.assertFalse(duplicate["created"])
        self.assertEqual((duplicate["rule"]["id"], duplicate["rule"]["yaml"]), (original["id"], new_yaml))
        self.assertEqual(duplicate["rule"]["origin"], "imported")
        self.assertEqual(self.client.get(f"/api/rules/{original['id']}/revisions/1").json()["yaml"], SAMPLE)

    def test_concurrent_saves_cannot_fork_or_overwrite_the_same_base(self):
        initial = self.create().json()["rule"]
        store = RuleStore(self.database)

        def save(level):
            payload = RevisionInput(
                filename=initial["filename"], yaml=SAMPLE.replace("level: low", f"level: {level}"),
                base_revision_id=initial["revision"]["id"],
            )
            try:
                return store.edit_rule(initial["id"], payload, validate_rule(payload.yaml)).created
            except RevisionConflict:
                return False

        with ThreadPoolExecutor(max_workers=2) as executor:
            self.assertEqual(sorted(executor.map(save, ["medium", "high"])), [False, True])
        self.assertEqual(self.client.get(f"/api/rules/{initial['id']}/revisions").json()["total"], 2)


class ExistingLibraryMigrationTests(unittest.TestCase):
    def test_legacy_uuid_source_validation_and_import_key_survive_migration(self):
        folder = self.enterContext(tempfile.TemporaryDirectory())
        database = Path(folder) / "legacy.db"
        source = SAMPLE.replace("\n", "\r\n")
        digest = hashlib.sha256(source.encode("utf-8")).hexdigest()
        identifier = str(uuid4())
        validation = validate_rule(source)
        with sqlite3.connect(database) as connection:
            connection.executescript((MIGRATION_DIR / "001_initial.sql").read_text(encoding="utf-8"))
            connection.execute(
                "INSERT INTO rules VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
                (identifier, "legacy.yml", source, digest, "2026-12-11T08:00:00+00:00",
                 validation.title, validation.status, validation.model_dump_json()),
            )
        connection.close()

        with ThreadPoolExecutor(max_workers=3) as executor:
            list(executor.map(lambda _: RuleStore(database).initialize(), range(3)))

        with TestClient(create_app(database, serve_frontend=False)) as client:
            rule = client.get(f"/api/rules/{identifier}").json()
            self.assertEqual(
                (rule["id"], rule["filename"], rule["yaml"], rule["sha256"], rule["imported_at"]),
                (identifier, "legacy.yml", source, digest, "2026-12-11T08:00:00+00:00"),
            )
            self.assertEqual((rule["revision"]["number"], rule["origin"]), (1, "imported"))
            self.assertEqual(rule["validation"], validation.model_dump(mode="json"))
            duplicate = client.post("/api/rules", json={"filename": "legacy.yml", "yaml": source})
            self.assertEqual(duplicate.status_code, 200)
            self.assertEqual(duplicate.json()["rule"]["id"], identifier)

        with sqlite3.connect(database) as connection:
            self.assertEqual(connection.execute("PRAGMA user_version").fetchone()[0], 10)
            self.assertEqual(connection.execute("PRAGMA foreign_key_check").fetchall(), [])
        connection.close()


if __name__ == "__main__":
    unittest.main()
