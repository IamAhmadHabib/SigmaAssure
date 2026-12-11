import hashlib
import tempfile
import unittest
from pathlib import Path

from fastapi.testclient import TestClient

from backend.main import MAX_CORPUS_REQUEST_BYTES, create_app
from backend.models import CORPUS_BATCH_SIZE, MAX_YAML_BYTES

SAMPLE = (Path(__file__).resolve().parents[2] / "fixtures/rules/lab-inventory-downloads.yml").read_text(encoding="utf-8")
COMMIT = "abcd" * 10


class CorpusImportTests(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.database = Path(folder.name) / "corpus.db"
        self.client = self.enterContext(TestClient(create_app(self.database, serve_frontend=False)))

    def import_folder(self, files, commit=None):
        response = self.client.post("/api/rules/import-folder", json={"files": files, "reported_commit": commit})
        self.assertEqual(response.status_code, 200, response.text)
        return response.json()

    def test_mixed_batch_reports_and_preserves_each_usable_file(self):
        original = "\ufeff" + SAMPLE.replace("\n", "\r\n") + "tags: [attack.execution]\r\n"
        report = self.import_folder({
            "snapshot/windows/valid.yml": original,
            "snapshot/other/excluded.yaml": SAMPLE.replace("process_creation", "file_event"),
            "snapshot/broken.yml": "title: [broken",
            "snapshot/unknown-selector.yml": SAMPLE.replace("executable and downloads", "unknown_selector"),
            "snapshot/bad-date.yml": SAMPLE + "date: 2026-19-01\n",
            "snapshot/../escape.yml": SAMPLE,
            "snapshot/oversize.yml": "x" * (MAX_YAML_BYTES + 1),
        }, COMMIT.upper())
        self.assertEqual(report["reported_commit"], COMMIT)
        passed, outside, invalid, bad_sigma, bad_date, bad_path, oversize = report["items"]
        self.assertEqual([row["status"] for row in report["items"]],
                         ["eligible", "excluded", "invalid", "invalid", "invalid", "invalid", "invalid"])
        self.assertEqual(passed["sha256"], hashlib.sha256(original.encode("utf-8")).hexdigest())
        self.assertEqual(passed["metadata"], {
            "sigma_id": "8c94360f-96bf-4cc6-8123-bd380ee2b92c", "rule_status": "experimental",
            "logsource": {"product": "windows", "category": "process_creation"}, "tags": ["attack.execution"],
        })
        self.assertEqual(outside["diagnostics"][0]["code"], "logsource")
        self.assertEqual(invalid["diagnostics"][0]["code"], "yaml_parse")
        self.assertEqual(bad_sigma["diagnostics"][0]["code"], "sigma_parse")
        self.assertEqual(bad_sigma["metadata"]["sigma_id"], passed["metadata"]["sigma_id"])
        self.assertEqual(bad_date["diagnostics"][0]["code"], "yaml_value")
        self.assertTrue(all(row["disposition"] == "imported" for row in (passed, outside, invalid, bad_sigma, bad_date)))
        self.assertTrue(all(row["disposition"] == "skipped" and row["rule_id"] is None for row in (bad_path, oversize)))
        with TestClient(create_app(self.database, serve_frontend=False)) as restarted:
            source_url = f"/api/rules/{passed['rule_id']}/revisions/1"
            saved = restarted.get(source_url).json()
            self.assertEqual((saved["yaml"], saved["revision"]["id"]), (original, passed["revision_id"]))
            entry = restarted.get(source_url + "/sources").json()["items"][0]
            self.assertEqual((entry["path"], entry["reported_commit"], entry["metadata"]),
                             (passed["path"], COMMIT, passed["metadata"]))
            self.assertEqual(restarted.get("/api/rules").json()["counts"],
                             {"total": 5, "eligible": 1, "excluded": 1, "invalid": 3})

    def test_retries_preserve_identity_and_attach_provenance_to_original_after_edit(self):
        prior = self.client.post("/api/rules", json={"filename": "inventory.yml", "yaml": SAMPLE}).json()["rule"]
        base = f"/api/rules/{prior['id']}/revisions"
        edit = self.client.post(base, json={
            "filename": prior["filename"], "yaml": SAMPLE.replace("level: low", "level: medium"),
            "base_revision_id": prior["revision"]["id"],
        })
        self.assertEqual(edit.status_code, 201, edit.text)
        files = {"first/inventory.yml": SAMPLE, "second/inventory.yml": SAMPLE}
        for _ in range(2):
            report = self.import_folder(files, COMMIT)
            for item in report["items"]:
                self.assertEqual((item["disposition"], item["rule_id"], item["revision_id"]),
                                 ("existing", prior["id"], prior["revision"]["id"]))
        self.import_folder({"first/inventory.yml": SAMPLE})
        sources = self.client.get(base + "/1/sources", params={"limit": 1, "offset": 1}).json()
        self.assertEqual((sources["total"], len(sources["items"])), (3, 1))
        self.assertEqual(self.client.get(base + "/2/sources").json()["total"], 0)
        self.assertEqual(self.client.get(base + "/3/sources").status_code, 404)
        self.assertEqual(self.client.get("/api/rules").json()["counts"]["total"], 1)
        latest = edit.json()["rule"]["revision"]["id"]
        deletion = self.client.post("/api/rules/delete", json={"base_revisions": {prior["id"]: latest}})
        self.assertEqual(deletion.status_code, 204)
        restored = self.import_folder({"first/inventory.yml": SAMPLE}, COMMIT)["items"][0]
        self.assertEqual((restored["disposition"], restored["rule_id"]), ("restored", prior["id"]))
        self.assertEqual(self.client.get(base).json()["total"], 2)
        self.assertEqual(self.client.get(base + "/1/sources").json()["total"], 3)

    def test_bad_batch_envelopes_are_rejected_before_writing(self):
        url = "/api/rules/import-folder"
        self.assertEqual(self.client.post(url, json={"files": {}}).status_code, 422)
        self.assertEqual(self.client.post(url, json={"files": {"x.yml": "x"}, "reported_commit": "short"}).status_code, 422)
        files = {f"file-{index}.yml": "x" for index in range(CORPUS_BATCH_SIZE + 1)}
        self.assertEqual(self.client.post(url, json={"files": files}).status_code, 422)
        result = self.client.post(url, content=b"x" * (MAX_CORPUS_REQUEST_BYTES + 1),
                                  headers={"content-type": "application/json"})
        self.assertEqual(result.status_code, 413)
        self.assertEqual(self.client.get("/api/rules").json()["counts"]["total"], 0)
