import hashlib
import tempfile
import unittest
from pathlib import Path
from uuid import uuid4

from fastapi.testclient import TestClient

from backend.main import create_app

SAMPLE = (Path(__file__).resolve().parents[2] / "fixtures/rules/lab-inventory-downloads.yml").read_text(encoding="utf-8")


class RuleOrganizationTests(unittest.TestCase):
    def setUp(self):
        directory = self.enterContext(tempfile.TemporaryDirectory())
        self.database = Path(directory) / "rules.sqlite3"
        self.client = self.enterContext(TestClient(create_app(self.database, serve_frontend=False)))

    def add_rule(self, name, level="low", *, authored=False):
        yaml = SAMPLE.replace("Lab Inventory From Downloads", name).replace("level: low", f"level: {level}")
        route = "/api/rules/create" if authored else "/api/rules"
        response = self.client.post(route, json={"filename": f"{name}.yml", "yaml": yaml})
        self.assertEqual(response.status_code, 201)
        return response.json()["rule"]

    def test_star_persists_without_a_revision_and_filters_before_pagination(self):
        beta = self.add_rule("Beta", "high", authored=True)
        alpha = self.add_rule("Alpha", "high", authored=True)
        self.add_rule("Gamma", "low")
        for rule in (beta, alpha):
            route = f"/api/rules/{rule['id']}/star"
            for _ in range(2):
                response = self.client.put(route, json={"starred": True})
                self.assertEqual(response.json(), {"starred": True})
            self.assertEqual(self.client.get(f"/api/rules/{rule['id']}/revisions").json()["total"], 1)

        with TestClient(create_app(self.database, serve_frontend=False)) as reopened:
            filters = {"starred": "true", "origin": "authored", "level": "high", "sort": "title", "limit": 1}
            page = reopened.get("/api/rules", params=filters).json()
            following = reopened.get("/api/rules", params={**filters, "offset": 1}).json()
            self.assertEqual(page["matches"], 2)
            self.assertEqual(page["counts"]["total"], 3)
            self.assertEqual((page["items"][0]["id"], following["items"][0]["id"]), (alpha["id"], beta["id"]))
            self.assertEqual(sum(day["count"] for day in page["activity"]), 3)
            created_on = alpha["imported_at"].split("T")[0]
            self.assertEqual(reopened.get("/api/rules", params={"created_on": created_on}).json()["matches"], 3)
            self.assertEqual(reopened.get("/api/rules", params={"q": alpha["validation"]["sigma_id"]}).json()["matches"], 3)

        bad = self.client.put(f"/api/rules/{alpha['id']}/star", json={"starred": "true"})
        self.assertEqual(bad.status_code, 422)
        self.assertEqual(self.client.put(f"/api/rules/{uuid4()}/star", json={"starred": True}).status_code, 404)
        self.assertEqual(self.client.get("/api/rules", params={"sort": "unsupported"}).status_code, 422)

    def test_duplicate_pins_the_exact_parent_and_retries_without_extra_rules(self):
        parent = self.add_rule("Inventory")
        route = f"/api/rules/{parent['id']}/revisions"
        edited = self.client.post(route, json={
            "filename": parent["filename"], "yaml": parent["yaml"].replace("level: low", "level: high"),
            "base_revision_id": parent["revision"]["id"],
        })
        self.assertEqual(edited.status_code, 201)
        duplicate_path = route + "/1/duplicate"
        request = {"request_id": str(uuid4())}
        first = self.client.post(duplicate_path, json=request)
        self.assertEqual(first.status_code, 201, first.text)
        copied = first.json()["rule"]
        self.assertEqual(copied["derived_from"], {
            "rule_id": parent["id"], "revision_id": parent["revision"]["id"], "revision_number": 1,
        })
        self.assertEqual(copied["validation"]["level"], "low")
        self.assertEqual(copied["validation"]["sigma_id"], request["request_id"])
        self.assertNotEqual(copied["validation"]["sigma_id"], parent["validation"]["sigma_id"])
        self.assertEqual(copied["sha256"], hashlib.sha256(copied["yaml"].encode("utf-8")).hexdigest())
        repeat = self.client.post(duplicate_path, json=request)
        self.assertEqual(repeat.status_code, 200)
        self.assertEqual(repeat.json()["rule"]["id"], copied["id"])
        self.assertEqual(self.client.post(route + "/2/duplicate", json=request).status_code, 409)
        self.assertEqual(self.client.get(route + "/1").json(), parent)

    def test_dashboard_facets_and_severity_use_current_active_revisions(self):
        source = SAMPLE.replace("status: experimental", "status: test").replace("level: low", "level: high")
        source += "\ntags: [attack.t1059.003, attack.execution]\n"
        first = self.client.post("/api/rules/create", json={"filename": "tagged.yml", "yaml": source}).json()["rule"]
        self.add_rule("Low priority")
        criteria = {"platform": "Windows", "sigma_status": "test", "attack_tag": "ATTACK.T1059.003",
                    "high_severity": True, "activity_days": 30, "limit": 1}
        result = self.client.get("/api/rules", params=criteria).json()
        self.assertEqual((result["matches"], result["items"][0]["id"]), (1, first["id"]))
        self.assertEqual(result["items"][0]["metadata"], {
            "platform": "windows", "sigma_status": "test", "attack_tags": ["attack.t1059.003", "attack.execution"],
        })
        self.assertEqual(result["facets"]["attack_tags"], ["attack.execution", "attack.t1059.003"])
        self.assertEqual(result["severities"]["high"], 1)
        self.assertEqual(len(result["activity"]), 30)
        self.assertEqual(sum(day["high_severity"] for day in result["activity"]), 1)
        endpoint = f"/api/rules/{first['id']}/revisions"
        response = self.client.post(endpoint, json={
            "filename": first["filename"], "yaml": source.replace("attack.t1059.003", "attack.t1082"),
            "base_revision_id": first["revision"]["id"],
        })
        self.assertEqual(response.status_code, 201)
        self.assertEqual(self.client.get("/api/rules", params=criteria).json()["matches"], 0)
        self.assertIn("attack.t1059.003", self.client.get(endpoint + "/1").json()["metadata"]["attack_tags"])
        listed = self.client.get("/api/rules").json()
        self.assertNotIn("attack.t1059.003", listed["facets"]["attack_tags"])
        self.assertEqual(len(listed["activity"]), 14)

    def test_conditions_preserve_operator_precedence_and_invalid_source_is_explicit(self):
        source = SAMPLE.replace("executable and downloads", "executable or not downloads")
        saved = self.client.post("/api/rules", json={"filename": "logic.yml", "yaml": source}).json()["rule"]
        result = self.client.get(f"/api/rules/{saved['id']}/revisions/1/logic")
        self.assertEqual(result.status_code, 200)
        data = result.json()
        self.assertEqual(data["tree"]["kind"], "or", data)
        self.assertEqual(data["tree"]["children"][1]["kind"], "not")
        self.assertEqual(data["selectors"][1]["alternatives"][0]["Image|contains"], "\\Downloads\\")

        invalid = self.client.post("/api/rules", json={"filename": "broken.yml", "yaml": "title: [broken"}).json()["rule"]
        path = f"/api/rules/{invalid['id']}/revisions/1"
        self.assertIsNone(self.client.get(path + "/logic").json()["tree"])
        self.assertEqual(self.client.post(path + "/duplicate", json={"request_id": str(uuid4())}).status_code, 422)
        review = self.client.get("/api/rules", params={"needs_attention": "true"}).json()
        self.assertEqual([item["id"] for item in review["items"]], [invalid["id"]])

    def test_removed_replay_routes_are_absent_from_the_api(self):
        rule = self.add_rule("Inventory")
        self.assertEqual(self.client.get("/api/replay/demo").status_code, 404)
        self.assertEqual(self.client.post(f"/api/rules/{rule['id']}/revisions/1/replay").status_code, 404)
        schema = self.client.get("/openapi.json").json()
        self.assertFalse(any("replay" in path for path in schema["paths"]))
