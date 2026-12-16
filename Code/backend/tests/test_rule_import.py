import hashlib
import tempfile
import unittest
from pathlib import Path

from fastapi.testclient import TestClient

from backend.main import MAX_REQUEST_BYTES, create_app

SAMPLE = (Path(__file__).resolve().parents[2] / "fixtures/rules/lab-inventory-downloads.yml").read_text(encoding="utf-8")


class RuleImportTests(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.database = Path(folder.name) / "library.db"
        self.client = self.enterContext(TestClient(create_app(self.database, serve_frontend=False)))

    def send(self, text: str = SAMPLE, *, filename: str = "inventory.yml", preview: bool = False):
        return self.client.post(
            "/api/rules/validate" if preview else "/api/rules",
            json={"filename": filename, "yaml": text},
        )

    def test_preview_checks_the_rule_without_saving_it(self):
        result = self.send(preview=True)
        self.assertEqual(result.status_code, 200)
        validation = result.json()
        self.assertEqual((validation["status"], validation["yaml_check"], validation["sigma_check"], validation["profile_check"]),
                         ("eligible", "pass", "pass", "pass"))
        self.assertEqual(self.client.get("/api/rules").json()["counts"]["total"], 0)

    def test_import_preserves_rule_content_and_survives_restart(self):
        created = self.send().json()
        rule = created["rule"]
        self.assertTrue(created["created"])
        self.assertEqual(rule["sha256"], hashlib.sha256(SAMPLE.encode("utf-8")).hexdigest())
        with TestClient(create_app(self.database, serve_frontend=False)) as restarted:
            self.assertEqual(restarted.get("/api/rules/" + rule["id"]).json()["yaml"], SAMPLE)

    def test_retry_returns_same_record(self):
        first = self.send()
        retry = self.send()
        self.assertEqual((first.status_code, retry.status_code), (201, 200))
        self.assertFalse(retry.json()["created"])
        self.assertEqual(first.json()["rule"]["id"], retry.json()["rule"]["id"])
        self.assertEqual(self.client.get("/api/rules").json()["counts"]["total"], 1)

    def test_same_filename_with_new_content_is_a_distinct_record(self):
        original = self.send().json()["rule"]
        edited = self.send(SAMPLE.replace("level: low", "level: medium")).json()["rule"]
        self.assertNotEqual(original["id"], edited["id"])
        self.assertEqual(self.client.get("/api/rules/" + original["id"]).json()["yaml"], SAMPLE)

    def test_malformed_yaml_and_unknown_selectors_are_distinct(self):
        invalid_yaml = self.send("title: [broken").json()["rule"]["validation"]
        self.assertEqual(invalid_yaml["yaml_check"], "fail")
        self.assertEqual(invalid_yaml["sigma_check"], "not_run")
        self.assertEqual(invalid_yaml["diagnostics"][0]["line"], 1)
        invalid_sigma = self.send(SAMPLE.replace("executable and downloads", "undefined_selector")).json()["rule"]["validation"]
        self.assertEqual(invalid_sigma["yaml_check"], "pass")
        self.assertEqual(invalid_sigma["sigma_check"], "fail")

    def test_unsupported_rule_is_retained_and_filterable(self):
        result = self.send(SAMPLE.replace("process_creation", "file_event")).json()["rule"]["validation"]
        self.assertEqual(result["status"], "excluded")
        self.assertEqual(result["sigma_check"], "pass")
        self.assertEqual(result["diagnostics"][0]["code"], "logsource")
        self.send(filename="second.yml")
        self.send(filename="third.yml")
        page = self.client.get("/api/rules", params={"q": "Inventory", "status": "eligible", "limit": 1}).json()
        self.assertEqual(page["matches"], 2)
        self.assertEqual(page["counts"], {"total": 3, "eligible": 2, "excluded": 1, "invalid": 0})
        self.assertEqual(len(page["items"]), 1)
        self.assertNotIn("yaml", page["items"][0])

    def test_duplicate_yaml_keys_and_anchors_are_diagnosed(self):
        for source, code in [
            ("title: One\ntitle: Two", "yaml_duplicate"),
            ("title: &label One\nother: *label", "yaml_anchor"),
        ]:
            with self.subTest(code=code):
                result = self.send(source, preview=True).json()
                self.assertEqual(result["diagnostics"][0]["code"], code)

    def test_complex_condition_is_excluded_before_parsing(self):
        source = SAMPLE.replace("executable and downloads", "(" * 25 + "executable" + ")" * 25)
        result = self.send(source, preview=True).json()
        self.assertEqual(result["status"], "excluded")
        self.assertEqual(result["sigma_check"], "not_run")
        self.assertEqual(result["diagnostics"][0]["code"], "condition_limit")

    def test_request_limits_and_bad_filenames(self):
        self.assertEqual(self.send(filename="../inventory.yml").status_code, 422)
        self.assertEqual(self.send("é" * 65536).status_code, 422)
        response = self.client.post(
            "/api/rules/validate", content=b"x" * (MAX_REQUEST_BYTES + 1),
            headers={"content-type": "application/json"},
        )
        self.assertEqual(response.status_code, 413)


if __name__ == "__main__":
    unittest.main()
