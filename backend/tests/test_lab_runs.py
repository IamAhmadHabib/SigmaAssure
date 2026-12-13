"""Offline M03 transport fixtures only. The byte stub contains no Windows events."""

import hashlib
import json
import sqlite3
import tempfile
import unittest
from concurrent.futures import ThreadPoolExecutor
from contextlib import closing
from pathlib import Path

from fastapi.testclient import TestClient

from backend.lab_runs import CONFIG_HASH, MAX_REPORT
from backend.main import create_app

PATH = "/api/lab-runs"
RUN = "RUN-20261213-120000-abc123"
OTHER = "RUN-20261213-120001-def456"
EVTX = b"ElfFile\0".ljust(4096, b"\0") + b"ElfChnk\0synthetic transport fixture".ljust(65536, b"\0")
HASH = hashlib.sha256(EVTX).hexdigest().upper()


def report(run_id=RUN, legacy=False):
    start = "2026-12-13T07:00:00.0010000Z"
    end = "2026-12-13T07:00:00.1050000Z"
    row = {
        "run_id": run_id, "status": "COMPLETED", "manifest_id": "placeholder-marker-v0",
        "environment": {"snapshot": "clean-baseline", "hypervisor": "Synthetic test fixture",
                        "guest_runner_sha256": "A" * 64, "vmx": "private-path"},
        "reset_before": {"snapshot": "clean-baseline", "ok": True},
        "reset_after": {"snapshot": "clean-baseline", "ok": True},
        "preflight": {"run_id": run_id, "passed": True, "checks": {
            "sysmon_running": True, "sysmon_log_readable": True, "marker_dir_clean": True,
            "no_previous_run_dirs": True,
        }},
        "execution": {"run_id": run_id, "started_utc": start, "ended_utc": end, "root_process_id": 4321,
                      "timed_out": False, "exit_code": 0, "marker_files": [{"name": "run.txt", "content": run_id}]},
        "time_window_utc": {"start": start, "end": end, "flush_sec": 10},
        "export": {"run_id": run_id, "channel": "Microsoft-Windows-Sysmon/Operational", "export_ok": True,
                   "event_count": 17, "evtx_sha256": HASH},
        "artifacts": [{"file": "sysmon.evtx", "sha256": HASH, "bytes": len(EVTX)}], "errors": [],
    }
    if legacy:
        row["test_command"] = "inert historical text"
    else:
        row["contract"] = "sigmaassure-m03-marker-v1"
        row["preflight"]["config_sha256"] = CONFIG_HASH.upper()
        row["preflight"]["checks"]["config_pinned"] = True
    return row


def encode(row):
    return (json.dumps(row, indent=2).replace("\n", "\r\n") + "\r\n").encode("utf-8-sig")


class LabRunTests(unittest.TestCase):
    def setUp(self):
        temporary = self.enterContext(tempfile.TemporaryDirectory())
        self.database = Path(temporary) / "test.sqlite3"
        self.client = self.enterContext(TestClient(create_app(self.database, serve_frontend=False)))

    def upload(self, row, evtx=EVTX):
        files = {"report": ("run.json", row if isinstance(row, bytes) else encode(row))}
        if evtx is not None:
            files["evtx"] = ("sysmon.evtx", evtx)
        return self.client.post(PATH, files=files)

    def test_original_and_current_records_round_trip_across_restart(self):
        for key in (RUN, OTHER):
            fixture = report(key, legacy=key == RUN)
            result = self.upload(fixture)
            self.assertEqual(result.status_code, 201, result.text)
            data = result.json()
            self.assertEqual(data["issues"], [])
            self.assertEqual(data["root_process_id"], 4321)
            self.assertNotIn("private-path", result.text)
            self.assertNotIn("inert historical text", result.text)
            self.assertEqual(data["evtx_sha256"], HASH.lower())
            self.assertEqual(data["report_sha256"], hashlib.sha256(encode(fixture)).hexdigest())
            self.assertEqual(self.upload(fixture).status_code, 200)
            with TestClient(create_app(self.database, serve_frontend=False)) as client:
                url = PATH + "/" + key
                self.assertEqual(client.get(url).json(), data)
                self.assertEqual(client.get(url + "/run.json").content, encode(fixture))
                self.assertEqual(client.get(url + "/sysmon.evtx").content, EVTX)
        history = self.client.get(PATH + "?offset=1&limit=1").json()
        self.assertEqual(history["total"], 2)
        self.assertEqual(len(history["items"]), 1)

    def test_invalid_uploads_leave_no_record(self):
        for raw in (b"{}", b'{"nested":{"same":1,"same":2}}', b"unreadable", b"\xff\xff"):
            self.assertEqual(self.upload(raw).status_code, 422)
        self.assertEqual(self.upload(b"X" * (MAX_REPORT + 1)).status_code, 413)
        self.assertEqual(self.client.post(PATH, json=report()).status_code, 415)
        self.assertEqual(self.client.post(PATH, files=[("report", ("run.json", b"x"))] * 2).status_code, 422)
        for content in (None, b"", b"invalid", EVTX[:-1] + b"x"):
            self.assertEqual(self.upload(report(), content).status_code, 422)
        for part, key, value in (
            ("preflight", "run_id", OTHER), ("execution", "run_id", OTHER), ("export", "run_id", OTHER),
            ("preflight", "passed", "true"), ("execution", "root_process_id", 0),
            ("time_window_utc", "end", "2020-01-01T00:00:00Z"), ("export", "channel", "other"),
            ("export", "evtx_sha256", "a" * 64), ("reset_before", "ok", 1),
        ):
            fixture = report()
            fixture[part][key] = value
            self.assertEqual(self.upload(fixture).status_code, 422, key)
        for edits in ({"manifest_id": "unknown"}, {"status": "STARTED"}, {"contract": "unknown"},
                      {"artifacts": []}, {"artifacts": report()["artifacts"] * 2},
                      {"artifacts": [{"file": "sysmon.evtx", "sha256": "a" * 64, "bytes": len(EVTX)}]}):
            self.assertEqual(self.upload(report() | edits).status_code, 422)
        self.assertEqual(self.client.get(PATH).json()["total"], 0)

    def test_failed_reset_stale_marker_and_missing_checks_are_flagged(self):
        fixture = report()
        fixture["reset_after"]["ok"] = False
        fixture["execution"]["marker_files"][0]["content"] = OTHER
        fixture["preflight"]["checks"].pop("sysmon_running")
        fixture["preflight"]["config_sha256"] = "c" * 64
        fixture["export"]["event_count"] = 0
        response = self.upload(fixture)
        self.assertEqual(response.status_code, 201)
        self.assertEqual(len(response.json()["issues"]), 5)
        self.assertFalse(response.json()["preflight"])

    def test_failure_without_capture_is_recorded_separately(self):
        fixture = report() | {"status": "PREFLIGHT_FAILED", "execution": None, "time_window_utc": None,
                              "export": None, "artifacts": [], "errors": ["private diagnostic"]}
        fixture["preflight"]["passed"] = False
        response = self.upload(fixture, None)
        self.assertEqual(response.status_code, 201, response.text)
        self.assertIsNone(response.json()["evtx_sha256"])
        self.assertTrue(response.json()["issues"])
        self.assertNotIn("private diagnostic", response.text)
        self.assertEqual(self.client.get(f"{PATH}/{RUN}/sysmon.evtx").status_code, 404)
        self.assertEqual(self.client.get(f"{PATH}/{OTHER}").status_code, 404)

    def test_retries_are_atomic_and_evidence_cannot_be_replaced(self):
        with ThreadPoolExecutor(max_workers=2) as workers:
            responses = list(workers.map(self.upload, [report(), report()]))
        self.assertEqual(sorted(res.status_code for res in responses), [200, 201])
        self.assertEqual(self.upload(report() | {"status": "TIMED_OUT"}).status_code, 409)
        self.assertEqual(self.client.get(f"{PATH}/{RUN}/run.json").content, encode(report()))
        with closing(sqlite3.connect(self.database)) as db, db:
            db.execute("UPDATE lab_runs SET evtx = ?", (b"unexpected change",))
        self.assertEqual(self.client.get(f"{PATH}/{RUN}/sysmon.evtx").status_code, 409)
