import tempfile
import unittest
from pathlib import Path

from fastapi.testclient import TestClient

from backend.main import create_app

SAMPLE = (Path(__file__).resolve().parents[2] / "fixtures/rules/lab-inventory-downloads.yml").read_text(encoding="utf-8")
FILENAME = "inventory.yml"


class RuleReviewTests(unittest.TestCase):
    def setUp(self):
        directory = self.enterContext(tempfile.TemporaryDirectory())
        self.client = self.enterContext(TestClient(create_app(Path(directory) / "rules.sqlite3", serve_frontend=False)))

    def preview(self, source):
        response = self.client.post("/api/rules/validate", json={"filename": FILENAME, "yaml": source})
        self.assertEqual(response.status_code, 200, response.text)
        return response.json()

    def test_mapping_reports_named_fields_across_alternatives_and_suggests_casing(self):
        source = """title: Inventory audit
logsource:
  product: windows
  category: process_creation
detection:
  selection:
    - Image|endswith: Inventory.exe
      image|contains: Lab
    - EventID: '1'
      LocalField: Lab
  other:
    Image|startswith: 'C:\\Lab'
  condition: selection and other
"""
        result = self.preview(source)
        self.assertEqual(result["status"], "eligible")
        mapping = result["review"]["mapping"]
        self.assertEqual(mapping["mapping_id"], "sysmon-process-create-v1")
        self.assertEqual(mapping["event_id"], 1)
        fields = {item["field"]: item for item in mapping["fields"]}
        self.assertEqual(fields["Image"]["selectors"], ["other", "selection"])
        self.assertEqual(fields["Image"]["path"], "EventData/Data[@Name='Image']")
        self.assertEqual(fields["EventID"]["path"], "System/EventID")
        self.assertIsNone(fields["image"]["path"])
        self.assertEqual(fields["image"]["suggested_field"], "Image")
        self.assertIsNone(fields["LocalField"]["path"])
        self.assertIsNone(fields["LocalField"]["suggested_field"])
        self.assertEqual(self.client.get("/api/rules").json()["matches"], 0)

    def test_non_sysmon_logsource_and_keyword_selector_are_reported_separately(self):
        foreign = self.preview(SAMPLE.replace("process_creation", "file_event"))
        self.assertEqual(foreign["status"], "excluded")
        self.assertIn("Windows process creation", foreign["review"]["mapping"]["reason"])
        self.assertEqual(foreign["review"]["mapping"]["fields"], [])

        keywords = self.preview(SAMPLE.replace("    Image|endswith:", "    -"))
        self.assertEqual(keywords["status"], "excluded")
        mapping = keywords["review"]["mapping"]
        self.assertEqual(mapping["keyword_selectors"], ["executable"])
        self.assertEqual(mapping["fields"][0]["selectors"], ["downloads"])

    def test_attack_release_distinguishes_active_retired_unknown_and_unchecked_tags(self):
        source = SAMPLE + """tags:
  - attack.t1059
  - attack.t1059.001
  - attack.t1086
  - attack.t1064
  - attack.t9999.001
  - attack.T1059
  - attack.t109
  - attack.execution
  - attack.g0001
  - detection.threat-hunting
"""
        result = self.preview(source)
        attack = result["review"]["attack"]
        self.assertEqual(attack["version"], "20.1")
        self.assertEqual(result["sigma_check"], "pass")
        tags = {item["tag"]: item for item in attack["tags"]}
        self.assertEqual(tags["attack.t1059"]["kind"], "technique")
        self.assertEqual(tags["attack.t1059.001"]["kind"], "subtechnique")
        self.assertEqual(tags["attack.t1059.001"]["name"], "PowerShell")
        self.assertEqual(tags["attack.execution"]["kind"], "tactic")
        self.assertEqual(tags["attack.T1059"]["suggested_tag"], "attack.t1059")
        self.assertEqual([item["state"] for item in tags.values()], [
            "active", "active", "revoked", "deprecated", "unknown", "invalid_format",
            "invalid_format", "active", "unchecked",
        ])
        self.assertNotIn("detection.threat-hunting", tags)

    def test_saved_review_uses_the_selected_immutable_source_and_is_advisory(self):
        first = SAMPLE + "tags: [attack.t9999]\n"
        response = self.client.post("/api/rules/create", json={"filename": FILENAME, "yaml": first})
        self.assertEqual(response.status_code, 201, response.text)
        saved = response.json()["rule"]
        revisions = f"/api/rules/{saved['id']}/revisions"
        second = first.replace("t9999", "t1059").replace("Image|contains", "LocalField|contains")
        response = self.client.post(revisions, json={
            "filename": FILENAME, "yaml": second, "base_revision_id": saved["revision"]["id"],
        })
        self.assertEqual(response.status_code, 201, response.text)

        for number, source in ((1, first), (2, second)):
            review = self.client.get(f"{revisions}/{number}/review")
            self.assertEqual(review.status_code, 200)
            self.assertEqual(review.json(), self.preview(source)["review"])
        self.assertEqual(self.client.get(f"{revisions}/1").json(), saved)
        self.assertEqual(self.client.get(f"{revisions}/3/review").status_code, 404)

    def test_review_explains_when_invalid_yaml_or_tag_shape_prevents_inspection(self):
        invalid = self.preview("title: [broken")
        self.assertEqual(invalid["yaml_check"], "fail")
        self.assertIn("valid standalone", invalid["review"]["mapping"]["reason"])
        self.assertIn("YAML rule mapping", invalid["review"]["attack"]["reason"])

        invalid_tags = self.preview(SAMPLE + "tags: attack.t1059\n")
        self.assertIn("YAML list", invalid_tags["review"]["attack"]["reason"])
