import unittest
from pathlib import Path
from tempfile import TemporaryDirectory

from fastapi.testclient import TestClient

from backend.main import create_app


class FixtureReplayTests(unittest.TestCase):
    def setUp(self):
        directory = self.enterContext(TemporaryDirectory())
        database = Path(directory) / "studio.db"
        self.client = self.enterContext(TestClient(create_app(database, serve_frontend=False)))
        response = self.client.get("/api/replay/demo")
        self.assertEqual(response.status_code, 200)
        demo = response.json()
        self.dataset = demo["dataset"]
        self.baseline, self.candidate = demo["revisions"]

    def test_two_demo_revisions_use_the_same_evidence_and_change_the_negative_outcome(self):
        baseline_response = self.client.post("/api/replay/demo/1")
        candidate_response = self.client.post("/api/replay/demo/2")
        self.assertEqual((baseline_response.status_code, candidate_response.status_code), (200, 200))
        before, after = baseline_response.json(), candidate_response.json()
        self.assertEqual((before["verdict"], after["verdict"]), ("failed", "passed"))
        for run, source in ((before, self.baseline), (after, self.candidate)):
            self.assertEqual(run["dataset_sha256"], self.dataset["sha256"])
            self.assertEqual(run["source_sha256"], source["source_sha256"])
            self.assertEqual(run["revision_id"], source["revision_id"])
        self.assertEqual([row["observed"] for row in before["cases"]], ["match", "match"])
        self.assertEqual([row["observed"] for row in after["cases"]], ["match", "no_match"])
        self.assertFalse(after["cases"][1]["checks"][-1]["matched"])
        self.assertEqual(self.client.get("/api/rules").json()["counts"]["total"], 0)
        self.assertEqual(self.client.post("/api/replay/demo/3").status_code, 404)

    def test_saved_replay_is_bound_to_the_selected_immutable_revision(self):
        first = self.client.post("/api/rules", json={"filename": "lab.yml", "yaml": self.baseline["yaml"]}).json()["rule"]
        rule_url = f"/api/rules/{first['id']}/revisions"
        second_response = self.client.post(rule_url, json={
            "filename": "lab.yml", "yaml": self.candidate["yaml"], "base_revision_id": first["revision"]["id"],
        })
        self.assertEqual(second_response.status_code, 201)
        second = second_response.json()["rule"]
        for rule, expected in ((first, "failed"), (second, "passed")):
            response = self.client.post(f"{rule_url}/{rule['revision']['number']}/replay")
            self.assertEqual(response.status_code, 200)
            run = response.json()
            self.assertEqual(run["verdict"], expected)
            self.assertEqual(run["revision_id"], rule["revision"]["id"])
            self.assertEqual(run["source_sha256"], rule["sha256"])
        self.assertEqual(self.client.post(f"{rule_url}/3/replay").status_code, 404)
        page = self.client.get("/api/rules", params={"q": "not in the library", "limit": 1}).json()
        self.assertEqual(page["matches"], 0)
        self.assertEqual(len(page["activity"]), 14)
        self.assertEqual(sum(day["count"] for day in page["activity"]), 1)

    def test_missing_fixture_fields_and_outside_profile_are_inconclusive(self):
        for source, reason in (
            (self.candidate["yaml"].replace("Image|contains", "MissingField|contains"), "MissingField"),
            (self.candidate["yaml"].replace("process_creation", "file_event"), "outside"),
        ):
            with self.subTest(reason=reason):
                rule = self.client.post("/api/rules", json={"filename": "other.yml", "yaml": source}).json()["rule"]
                response = self.client.post(f"/api/rules/{rule['id']}/revisions/1/replay")
                self.assertEqual(response.status_code, 200)
                result = response.json()
                self.assertEqual(result["verdict"], "inconclusive")
                for case in result["cases"]:
                    self.assertIsNone(case["observed"])
                    self.assertIn(reason, case["reason"])
