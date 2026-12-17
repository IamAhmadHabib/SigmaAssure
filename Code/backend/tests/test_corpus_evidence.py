import hashlib
import json
import subprocess
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
from uuid import uuid4

from fastapi.testclient import TestClient

from backend import corpus_snapshot
from backend.main import create_app
from backend.matcher import HuntExecution, PinnedMatcher
from backend.models import MatcherAvailability

FIXTURE = Path(__file__).resolve().parents[2] / "fixtures/rules/lab-inventory-downloads.yml"
SOURCE = FIXTURE.read_text(encoding="utf-8")
COMMIT = "a" * 40
SNAPSHOT = "test-process-creation"
CHANGED = SOURCE.replace("LabInventory.exe", "SpreadsheetSample.exe")


def digest(source: str) -> str:
    return hashlib.sha256(source.encode("utf-8")).hexdigest()


class CorpusEvidenceTests(unittest.TestCase):
    def setUp(self):
        temporary = tempfile.TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        self.root = Path(temporary.name)
        self.database = self.root / "rules.sqlite3"
        self.client = self.enterContext(TestClient(create_app(self.database, serve_frontend=False)))
        self.manifest = {
            "id": SNAPSHOT, "name": "Test pinned process creation", "repository": "SigmaHQ/sigma",
            "commit": COMMIT, "git_tree": "b" * 40, "subtree": "rules/windows/process_creation",
            "files": {"good.yml": digest(SOURCE), "other.yml": digest(CHANGED)},
        }
        self.path = self.root / "manifest.json"
        self.path.write_text(json.dumps(self.manifest), encoding="utf-8")
        self.enterContext(patch.object(corpus_snapshot, "MANIFEST", self.path))
        corpus_snapshot.pinned_snapshot.cache_clear()
        self.addCleanup(corpus_snapshot.pinned_snapshot.cache_clear)
        self.verify = f"/api/rules/corpus-snapshots/{SNAPSHOT}/verify"

    def test_verification_reports_every_identity_mismatch_without_writes(self):
        response = self.client.post(self.verify, json={"files": self.manifest["files"]})
        self.assertEqual(response.status_code, 200, response.text)
        self.assertTrue(response.json()["verified"])
        self.assertEqual(response.json()["snapshot"]["manifest_sha256"], hashlib.sha256(self.path.read_bytes()).hexdigest())
        files = {"good.yml": digest(CHANGED), "unexpected.yml": digest(SOURCE)}
        report = self.client.post(self.verify, json={"files": files}).json()
        self.assertFalse(report["verified"])
        self.assertEqual(report["matching_files"], 0)
        self.assertEqual(report["missing"], ["other.yml"])
        self.assertEqual(report["unexpected"], ["unexpected.yml"])
        self.assertEqual(report["changed"], [{
            "path": "good.yml", "expected_sha256": digest(SOURCE), "actual_sha256": digest(CHANGED),
        }])
        self.assertEqual(self.client.get("/api/rules").json()["counts"]["total"], 0)
        self.assertEqual(self.client.post(self.verify, json={"files": {"good.yml": "not-a-digest"}}).status_code, 422)
        self.assertEqual(self.client.post("/api/rules/corpus-snapshots/unknown/verify", json={"files": {}}).status_code, 404)

    def test_pinned_import_rechecks_bytes_and_preserves_provenance(self):
        upload = "/api/rules/import-folder"
        reported = self.client.post(upload, json={"reported_commit": COMMIT, "files": {"good.yml": SOURCE}}).json()["items"][0]
        sources = f"/api/rules/{reported['rule_id']}/revisions/1/sources"
        first_source = self.client.get(sources).json()["items"][0]
        self.assertIsNone(first_source["verified_manifest_sha256"])
        failed = self.client.post(upload, json={
            "snapshot_id": SNAPSHOT, "files": {"good.yml": CHANGED, "unexpected.yml": SOURCE},
        }).json()
        self.assertEqual(failed["reported_commit"], COMMIT)
        self.assertEqual([row["diagnostics"][0]["code"] for row in failed["items"]],
                         ["snapshot_bytes_changed", "snapshot_unexpected_path"])
        self.assertTrue(all(row["disposition"] == "skipped" and row["revision_id"] is None for row in failed["items"]))
        self.assertEqual(self.client.get("/api/rules").json()["counts"]["total"], 1)
        pinned = self.client.post(upload, json={"snapshot_id": SNAPSHOT, "files": {"good.yml": SOURCE}}).json()
        proof = pinned["snapshot"]["manifest_sha256"]
        self.assertEqual(pinned["items"][0]["revision_id"], reported["revision_id"])
        self.assertEqual(pinned["items"][0]["disposition"], "existing")
        self.assertEqual(pinned["items"][0]["verified_manifest_sha256"], proof)
        self.client.post(upload, json={"reported_commit": COMMIT, "files": {"good.yml": SOURCE}})
        saved = self.client.get(sources).json()["items"]
        self.assertEqual(len(saved), 1)
        self.assertEqual(saved[0]["verified_manifest_sha256"], proof)
        self.assertEqual(saved[0]["recorded_at"], first_source["recorded_at"])
        self.assertTrue(saved[0]["verified_at"])
        self.assertEqual(saved[0]["metadata"]["logsource"], {"product": "windows", "category": "process_creation"})
        self.assertTrue(saved[0]["metadata"]["sigma_id"])
        self.assertEqual(self.client.post(upload, json={
            "snapshot_id": SNAPSHOT, "reported_commit": "b" * 40, "files": {"good.yml": SOURCE},
        }).status_code, 409)


class MatcherInventoryTests(unittest.TestCase):
    def setUp(self):
        temporary = tempfile.TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        self.path = Path(temporary.name) / "rules.sqlite3"
        self.executable = self.path.parent / "chainsaw.exe"
        self.runner = PinnedMatcher(self.executable)
        self.client = self.enterContext(TestClient(create_app(self.path, serve_frontend=False, matcher=self.runner)))

    def enable_test_matcher(self):
        self.enterContext(patch.object(
            self.runner, "availability", return_value=MatcherAvailability(profile=self.runner.profile, available=True),
        ))

    def save(self, filename: str = "probe.yml", source: str = SOURCE):
        response = self.client.post("/api/rules", json={"filename": filename, "yaml": source})
        self.assertEqual(response.status_code, 201, response.text)
        return response.json()["rule"]

    def load(self, *rules):
        return self.client.post("/api/rules/matcher-load", json={
            "revision_ids": [rule["revision"]["id"] for rule in rules],
        })

    def test_unavailable_and_invalid_requests_are_explicit(self):
        rule = self.save()
        self.assertFalse(self.client.get("/api/rules/matcher").json()["available"])
        self.executable.write_bytes(b"unverified executable")
        self.assertIn("pinned SHA-256", self.client.get("/api/rules/matcher").json()["reason"])
        self.assertEqual(self.load(rule).status_code, 503)
        self.assertEqual(self.load(rule, rule).status_code, 422)
        unknown = {"revision": {"id": str(uuid4())}}
        self.assertEqual(self.load(rule, unknown).status_code, 404)
        self.assertEqual(self.client.get(f"/api/rules/{rule['id']}/revisions/1/matcher-load").json()["assessment"], None)

    def test_load_result_is_independent_and_tied_to_exact_revision(self):
        self.enable_test_matcher()
        outside_source = SOURCE.replace(
            "Image|endswith: '\\LabInventory.exe'", "Image|endswith|all:\n      - Inventory.exe\n      - LabInventory.exe",
        )
        outside = self.save("outside.yml", outside_source)
        malformed = self.save("invalid.yml", "title: [")
        linux = self.save("linux.yml", SOURCE.replace("product: windows", "product: linux"))
        summary = "/api/rules/matcher-summary"
        counts = {"loaded": 0, "adapted": 0, "skipped": 0, "error": 0, "unchecked": 3}
        self.assertEqual(self.client.get(summary).json(), counts)
        outcome = subprocess.CompletedProcess([], 0, stdout="[]", stderr="[+] Loaded 1 detection rules\n")
        with patch.object(self.runner, "run_probe", return_value=HuntExecution(outcome)) as probe:
            first = self.load(outside, malformed, linux)
            self.assertEqual(first.status_code, 200, first.text)
            items = first.json()["items"]
            self.assertEqual(outside["validation"]["status"], "excluded")
            self.assertEqual([item["state"] for item in items], ["loaded", "skipped", "skipped"])
            self.assertEqual([item["code"] for item in items],
                             ["matcher_loaded", "sigma_not_validated", "fixture_out_of_scope"])
            self.assertEqual(items[0]["source_sha256"], outside["sha256"])
            self.assertEqual(items[0]["probe_matches"], 0)
            self.assertEqual(self.load(outside, malformed, linux).json(), first.json())
            probe.assert_called_once_with(outside_source.encode())
        self.assertEqual(self.client.get(summary).json(), {**counts, "loaded": 1, "skipped": 2, "unchecked": 0})
        revised = self.client.post(f"/api/rules/{outside['id']}/revisions", json={
            "filename": "outside.yml", "yaml": SOURCE, "base_revision_id": outside["revision"]["id"],
        })
        self.assertEqual(revised.status_code, 201, revised.text)
        base = f"/api/rules/{outside['id']}/revisions"
        self.assertEqual(self.client.get(f"{base}/1/matcher-load").json()["assessment"], items[0])
        self.assertIsNone(self.client.get(f"{base}/2/matcher-load").json()["assessment"])
        self.assertEqual(self.client.get(summary).json(), {**counts, "skipped": 2, "unchecked": 1})

    def test_matcher_timeout_can_be_retried_and_loader_rejection_has_reason(self):
        self.enable_test_matcher()
        rule = self.save()
        with patch.object(self.runner, "run_probe", side_effect=subprocess.TimeoutExpired("chainsaw", 1)):
            first = self.load(rule).json()["items"][0]
        self.assertEqual((first["state"], first["code"]), ("error", "matcher_timeout"))
        rejection = subprocess.CompletedProcess([], 1, stdout="", stderr="No valid detection rules were found in the provided paths")
        lint = subprocess.CompletedProcess([], 0, stdout="", stderr="\x1b[33m[!] : unsupported modifiers - windash\x1b[0m\n")
        with patch.object(self.runner, "run_cli", side_effect=[rejection, lint]) as process:
            retry = self.load(rule).json()["items"][0]
        self.assertEqual((retry["state"], retry["code"]), ("skipped", "matcher_rejected_rule"))
        self.assertIn("unsupported modifiers - windash", retry["message"])
        self.assertEqual(process.call_count, 2)
        self.assertEqual(self.client.get(f"/api/rules/{rule['id']}/revisions/1/matcher-load").json()["assessment"], retry)

    def test_actual_pinned_matcher_loads_positive_and_quiet_revisions(self):
        local = PinnedMatcher()
        if not local.availability().available:
            self.skipTest("Pinned Windows Chainsaw installation is required for the real matcher check.")
        positive = self.save("positive.yml")
        quiet = self.save("quiet.yml", CHANGED)
        with TestClient(create_app(self.path, serve_frontend=False, matcher=local)) as client:
            response = client.post("/api/rules/matcher-load", json={"revision_ids": [
                positive["revision"]["id"], quiet["revision"]["id"],
            ]})
        self.assertEqual(response.status_code, 200, response.text)
        assessments = response.json()["items"]
        self.assertEqual([(row["state"], row["loaded_rules"], row["probe_matches"]) for row in assessments],
                         [("loaded", 1, 1), ("loaded", 1, 0)])

    def test_actual_matcher_supports_regex_i_with_separate_input_evidence(self):
        local = PinnedMatcher()
        if not local.availability().available:
            self.skipTest("Pinned Windows Chainsaw installation is required for the real matcher check.")
        source = SOURCE.replace(
            "Image|endswith: '\\LabInventory.exe'", r"Image|re|i: 'LABINVENTORY\.EXE$'",
        )
        rule = self.save("regex-i.yml", source)
        with TestClient(create_app(self.path, serve_frontend=False, matcher=local)) as client:
            response = client.post("/api/rules/matcher-load", json={"revision_ids": [rule["revision"]["id"]]})
            self.assertEqual(response.status_code, 200, response.text)
            row = response.json()["items"][0]
            self.assertEqual((row["state"], row["code"], row["probe_matches"]), ("loaded", "matcher_loaded_compatible", 1))
            self.assertEqual(row["source_sha256"], digest(source))
            self.assertNotEqual(row["source_sha256"], row["adaptation"]["input_sha256"])
            self.assertEqual(row["adaptation"]["original_rejection"], "unsupported modifiers - i")
            self.assertEqual(client.get("/api/rules/matcher-summary").json(),
                             {"loaded": 1, "adapted": 1, "skipped": 0, "error": 0, "unchecked": 0})
