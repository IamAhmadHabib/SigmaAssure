import base64
import hashlib
import json
import sqlite3
import subprocess
import tempfile
import unittest
from concurrent.futures import ThreadPoolExecutor
from contextlib import closing
from pathlib import Path
from threading import Event
from unittest.mock import patch
from uuid import uuid4

from fastapi.testclient import TestClient

from backend.main import create_app
from backend.matcher import PinnedMatcher
from backend.models import MatcherAvailability

FIXTURES = Path(__file__).resolve().parents[2] / "fixtures"
SOURCE = (FIXTURES / "rules/lab-inventory-downloads.yml").read_text(encoding="utf-8")
EVENTS = (FIXTURES / "matcher/sysmon-process-create.json").read_bytes()
RUNS = "/api/detection-runs"


class DetectionRunTests(unittest.TestCase):
    def setUp(self):
        temporary = self.enterContext(tempfile.TemporaryDirectory())
        self.database = Path(temporary) / "test.sqlite3"
        self.matcher = PinnedMatcher()
        self.client = self.enterContext(TestClient(create_app(self.database, serve_frontend=False, matcher=self.matcher)))

    def save(self, source=SOURCE, filename="inventory.yml"):
        response = self.client.post("/api/rules", json={"filename": filename, "yaml": source})
        self.assertEqual(response.status_code, 201, response.text)
        return response.json()["rule"]

    def revise(self, rule, source):
        response = self.client.post(f"/api/rules/{rule['id']}/revisions", json={
            "filename": rule["filename"], "yaml": source, "base_revision_id": rule["revision"]["id"],
        })
        self.assertEqual(response.status_code, 201, response.text)
        return response.json()["rule"]

    def payload(self, rule, *, events=EVENTS, candidate=None):
        return {
            "request_id": str(uuid4()), "baseline_revision_id": rule["revision"]["id"],
            "candidate_revision_id": candidate["revision"]["id"] if candidate else None,
            "filename": "events.json", "events_base64": base64.b64encode(events).decode(),
        }

    def available(self):
        self.enterContext(patch.object(self.matcher, "availability", return_value=MatcherAvailability(
            profile=self.matcher.profile, available=True,
        )))

    def require_binary(self):
        if not self.matcher.availability().available:
            self.skipTest("The pinned Windows binary is needed for this end-to-end test.")

    def test_sample_endpoint_serves_the_pinned_events(self):
        response = self.client.get(RUNS + "/sample-events")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.headers["content-type"], "application/json")
        self.assertEqual(response.content, EVENTS)

    def test_real_matcher_retains_exact_bytes_and_compares_saved_revisions(self):
        self.require_binary()
        broad = self.save(SOURCE.replace("condition: executable and downloads", "condition: executable"))
        narrow = self.revise(broad, SOURCE)
        raw = b" \r\n" + EVENTS.replace(b"\n", b"\r\n")
        payload = self.payload(broad, events=raw, candidate=narrow)
        response = self.client.post(RUNS, json=payload)
        self.assertEqual(response.status_code, 201, response.text)
        report = response.json()
        self.assertEqual(report["state"], "finished")
        self.assertEqual(report["inputs"]["sha256"], hashlib.sha256(raw).hexdigest())
        self.assertEqual((report["inputs"]["event_count"], report["inputs"]["attribution"]), (2, "unattributed"))
        self.assertEqual([revision["sha256"] for revision in report["revisions"]], [broad["sha256"], narrow["sha256"]])
        self.assertEqual([revision["revision_id"] for revision in report["revisions"]],
                         [broad["revision"]["id"], narrow["revision"]["id"]])
        self.assertEqual(report["difference"], {"retained": [1], "gained": [], "lost": [2]})
        before, after = [revision["result"] for revision in report["revisions"]]
        self.assertEqual([item["record_id"] for item in before["matches"]], ["1", "2"])
        self.assertEqual([item["record_id"] for item in after["matches"]], ["1"])
        self.assertEqual(before["loaded_rules"], 1)
        self.assertIn("--mapping", before["commands"][0])

        endpoint = f"{RUNS}/{report['id']}"
        export = self.client.get(endpoint + "/export")
        self.assertIn("attachment", export.headers["content-disposition"])
        self.assertEqual(export.headers["cache-control"], "no-store")
        self.assertEqual(export.json(), report)
        self.assertEqual(self.client.get(endpoint + "/input").content, raw)
        reverse = self.client.post(RUNS, json=self.payload(narrow, events=raw, candidate=broad)).json()
        self.assertEqual(reverse["difference"], {"retained": [1], "gained": [2], "lost": []})
        self.assertEqual(self.client.get(RUNS + "?limit=1").json()["items"][0]["id"], reverse["id"])
        with closing(sqlite3.connect(self.database)) as connection:
            self.assertEqual(connection.execute("SELECT count(*) FROM detection_inputs").fetchone()[0], 1)

        with patch.object(self.matcher, "hunt", side_effect=AssertionError("retry executed the matcher")):
            retry = self.client.post(RUNS, json=payload)
        self.assertEqual(retry.status_code, 200)
        self.assertEqual(retry.json(), report)
        self.assertEqual(self.client.post(RUNS, json={**payload, "filename": "other.json"}).status_code, 409)
        with TestClient(create_app(self.database, serve_frontend=False, matcher=self.matcher)) as client:
            self.assertEqual(client.get(endpoint).json(), report)

    def test_real_quiet_result_and_rule_rejection_have_distinct_evidence(self):
        self.require_binary()
        quiet = self.save(SOURCE.replace("LabInventory.exe", "QuietSample.exe"))
        rejected = self.revise(quiet, SOURCE.replace(
            "Image|contains: '\\Downloads\\'", "CommandLine|fieldref: 'OriginalFileName'",
        ))
        result = self.client.post(RUNS, json=self.payload(quiet, candidate=rejected)).json()
        baseline, candidate = [revision["result"] for revision in result["revisions"]]
        self.assertEqual((baseline["state"], baseline["loaded_rules"], baseline["matches"]), ("completed", 1, []))
        self.assertEqual((candidate["state"], candidate["loaded_rules"], candidate["matches"]), ("skipped", 0, None))
        self.assertEqual(candidate["code"], "matcher_rejected_rule")
        self.assertIn("fieldref", candidate["message"])
        self.assertIsNone(result["difference"])

    def test_windash_adaptation_matches_all_five_spellings_in_detection_runs(self):
        self.require_binary()
        source = SOURCE.replace("Image|contains: '\\Downloads\\'", "CommandLine|contains|windash: '-inventory'")
        rule = self.save(source)
        records = []
        for number, flag in enumerate(("-inventory", "/inventory", "–inventory", "—inventory", "―inventory", "-other"), 1):
            event = json.loads(EVENTS)[0]
            event["Event"]["System"]["EventRecordID"] = number
            event["Event"]["EventData"]["CommandLine"] = "LabInventory.exe " + flag
            records.append(event)
        response = self.client.post(RUNS, json=self.payload(rule, events=json.dumps(records).encode()))
        self.assertEqual(response.status_code, 201, response.text)
        revision = response.json()["revisions"][0]
        result = revision["result"]
        self.assertEqual(result["state"], "completed", result["message"])
        self.assertEqual([event["row"] for event in result["matches"]], [1, 2, 3, 4, 5])
        self.assertNotEqual(revision["sha256"], result["adaptation"]["input_sha256"])
        self.assertEqual(result["adaptation"]["original_rejection"], "unsupported modifiers - windash")

    def test_windash_and_contains_on_one_field_stay_conjunctive(self):
        self.require_binary()
        source = SOURCE.replace("Image|contains: '\\Downloads\\'", (
            "CommandLine|contains: 'marker'\n    CommandLine|contains|windash: '-inventory-check'"
        ))
        rule = self.save(source)
        direct = self.revise(rule, source.replace(
            "CommandLine|contains|windash: '-inventory-check'",
            "CommandLine|re: '(?:-|/|\u2013|\u2014|\u2015)[Ii][Nn][Vv][Ee][Nn][Tt][Oo][Rr][Yy]-[Cc][Hh][Ee][Cc][Kk]'",
        ))
        records = []
        for number, text in enumerate(("marker /INVENTORY-check", "marker /inventory/check",
                                        "marker", "/inventory-check", "marker /ınventory-check"), 1):
            event = json.loads(EVENTS)[0]
            event["Event"]["System"]["EventRecordID"] = number
            event["Event"]["EventData"]["CommandLine"] = text
            records.append(event)
        response = self.client.post(RUNS, json=self.payload(rule, events=json.dumps(records).encode(), candidate=direct))
        self.assertEqual(response.status_code, 201, response.text)
        run = response.json()
        self.assertEqual(run["difference"], {"retained": [1], "gained": [], "lost": []})
        self.assertIsNotNone(run["revisions"][0]["result"]["adaptation"])
        self.assertIsNone(run["revisions"][1]["result"]["adaptation"])

    def test_infrastructure_failures_and_invalid_matcher_output_produce_no_claim(self):
        rule = self.save()
        original_mapping = self.matcher.mapping
        with patch.object(self.matcher, "mapping", original_mapping + b"\n"), patch.object(self.matcher, "hunt") as hunt:
            result = self.client.post(RUNS, json=self.payload(rule)).json()["revisions"][0]["result"]
            hunt.assert_not_called()
        self.assertEqual((result["state"], result["code"], result["matches"]), ("failed", "mapping_hash_mismatch", None))
        with patch.object(self.matcher, "executable", self.database.with_name("missing-chainsaw.exe")):
            result = self.client.post(RUNS, json=self.payload(rule)).json()["revisions"][0]["result"]
        self.assertEqual((result["code"], result["matches"]), ("matcher_unavailable", None))

        self.available()
        with patch.object(self.matcher, "hunt", side_effect=subprocess.TimeoutExpired("chainsaw", 8)):
            result = self.client.post(RUNS, json=self.payload(rule)).json()["revisions"][0]["result"]
        self.assertEqual((result["code"], result["matches"]), ("matcher_timeout", None))

        wrong = json.loads(EVENTS)[0]
        wrong["Event"]["System"]["EventRecordID"] = 9
        output = [{"group": "Sysmon Process Create", "kind": "individual", "source": "sigma",
                   "id": rule["validation"]["sigma_id"], "document": {"kind": "json", "path": "events.json", "data": wrong}}]
        phantom = subprocess.CompletedProcess(
            [], 0, stdout=json.dumps(output), stderr="[+] Loaded 1 detection rules\n[+] 1 Detections found on 1 documents\n",
        )
        with patch.object(self.matcher, "run_cli", return_value=phantom):
            result = self.client.post(RUNS, json=self.payload(rule)).json()["revisions"][0]["result"]
        self.assertEqual((result["state"], result["code"], result["matches"]), ("failed", "matcher_evidence_invalid", None))

    def test_invalid_event_inputs_and_unknown_revisions_leave_no_run(self):
        rule = self.save()
        documents = json.loads(EVENTS)
        duplicate = [documents[0], json.loads(json.dumps(documents[0]))]
        duplicate[1]["Event"]["System"]["Computer"] = duplicate[1]["Event"]["System"]["Computer"].upper()
        for raw in [b"invalid", b"\xff", b"[]", b'{"Event": {}, "Event": {}}', json.dumps(duplicate).encode()]:
            with self.subTest(raw=raw[:22]):
                self.assertEqual(self.client.post(RUNS, json=self.payload(rule, events=raw)).status_code, 422)
        bad = self.payload(rule)
        self.assertEqual(self.client.post(RUNS, json={**bad, "events_base64": "!!!!!"}).status_code, 422)
        self.assertEqual(self.client.post(RUNS, json={**bad, "baseline_revision_id": str(uuid4())}).status_code, 404)
        self.assertEqual(self.client.post(RUNS, json={**bad, "candidate_revision_id": bad["baseline_revision_id"]}).status_code, 422)
        other = self.save(filename="separate.yml")
        self.assertEqual(self.client.post(RUNS, json=self.payload(rule, candidate=other)).status_code, 422)
        self.assertEqual(self.client.get(RUNS).json()["total"], 0)

    def test_duplicate_live_request_and_interruption_recovery_do_not_fabricate_results(self):
        self.available()
        rule = self.save()
        payload = self.payload(rule)
        endpoint = f"{RUNS}/{payload['request_id']}"
        started, release = Event(), Event()

        def paused(_, args, timeout):
            started.set()
            if not release.wait(timeout):
                raise AssertionError("test did not release the waiting matcher")
            return subprocess.CompletedProcess(
                args, 0, stdout="[]", stderr="[+] Loaded 1 detection rules\n[+] 0 Detections found on 0 documents\n",
            )

        with patch.object(self.matcher, "run_cli", side_effect=paused) as invocation, ThreadPoolExecutor(1) as workers:
            first = workers.submit(self.client.post, RUNS, json=payload)
            try:
                self.assertTrue(started.wait(5))
                duplicate = self.client.post(RUNS, json=payload)
                self.assertEqual(duplicate.status_code, 200)
                self.assertEqual(duplicate.json()["state"], "running")
                self.assertIsNone(duplicate.json()["revisions"][0]["result"])
                # Simulate a lost worker lease while the original request is still in flight.
                with closing(sqlite3.connect(self.database)) as connection, connection:
                    connection.execute("UPDATE detection_runs SET expires_at = '2000-01-01' WHERE id = ?",
                                       (payload["request_id"],))
                interrupted = self.client.get(endpoint).json()
                self.assertEqual(interrupted["state"], "interrupted")
                self.assertIsNone(interrupted["revisions"][0]["result"])
            finally:
                release.set()
            self.assertEqual(first.result(timeout=5).json(), interrupted)
            self.assertEqual(invocation.call_count, 1)
        self.assertEqual(self.client.get(endpoint + "/input").content, EVENTS)
