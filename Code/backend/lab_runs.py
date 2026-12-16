"""Data-only intake for M03 marker runs. Nothing from a report is executable."""

import hashlib
import json
import re
from contextlib import closing
from datetime import datetime
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, ValidationError, field_validator

from .detection_runs import CHANNEL, unique_json_fields
from .models import SHA256
from .store import RevisionConflict, RuleNotFound, RuleStore, now

MAX_REPORT = 256 * 1024
MAX_EVTX = 64 * 1024 * 1024
RUN_ID = r"^RUN-[0-9]{8}-[0-9]{6}-[0-9a-f]{6}$"
CONFIG_HASH = "055febc600e6d7448cdf3812307275912927a62b1f94d0d933b64b294bc87162"
CHECKS = ("sysmon_running", "sysmon_log_readable", "marker_dir_clean", "no_previous_run_dirs")
Digest = Annotated[str, Field(pattern=r"^[a-fA-F0-9]{64}$")]
RunId = Annotated[str, Field(pattern=RUN_ID)]
Status = Literal["COMPLETED", "TIMED_OUT", "INFRA_ERROR", "CANCELLED", "PREFLIGHT_FAILED"]


class LabData(BaseModel):
    # Unused fields (including local paths and command text) stay in the original file only.
    model_config = ConfigDict(strict=True)


class Environment(LabData):
    hypervisor: str = Field(min_length=1, max_length=160)
    snapshot: str = Field(min_length=1, max_length=128)
    guest_runner_sha256: Digest


class Reset(LabData):
    snapshot: str
    ok: bool


class Preflight(LabData):
    run_id: RunId
    passed: bool
    checks: dict[str, bool]
    config_sha256: Digest | None = None


class Execution(LabData):
    run_id: RunId
    root_process_id: int = Field(gt=0, le=2**32 - 1)
    started_utc: str
    ended_utc: str
    timed_out: bool
    exit_code: int | None
    marker_files: list[dict[str, str]]


class Window(LabData):
    start: str
    end: str
    flush_sec: int = Field(ge=0, le=3600)

    @field_validator("start", "end")
    @classmethod
    def utc_only(cls, value: str) -> str:
        if not re.fullmatch(r"[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}(?:\.[0-9]{1,7})?(?:Z|\+00:00)", value):
            raise ValueError("Use guest UTC.")
        datetime.fromisoformat(value)
        return value


class Export(LabData):
    run_id: RunId
    channel: str
    export_ok: bool
    evtx_sha256: Digest | None
    event_count: int = Field(ge=0, le=2**32 - 1)


class Artifact(LabData):
    file: str
    sha256: Digest
    bytes: int = Field(ge=0)


class RunReport(LabData):
    contract: Literal["sigmaassure-m03-marker-v1"] | None = None
    run_id: RunId
    manifest_id: Literal["placeholder-marker-v0"]
    status: Status
    environment: Environment
    reset_before: Reset | None
    reset_after: Reset | None
    preflight: Preflight | None
    execution: Execution | None
    time_window_utc: Window | None
    export: Export | None
    artifacts: list[Artifact]
    errors: list[str]


class LabRun(BaseModel):
    run_id: RunId
    imported_at: str
    status: Status
    manifest_id: str
    environment: Environment
    reset_before: bool | None
    reset_after: bool | None
    preflight: bool | None
    checks: dict[str, bool]
    config_sha256: Digest | None
    window: Window | None
    root_process_id: int | None
    event_count: int | None
    report_sha256: SHA256
    evtx_sha256: SHA256 | None
    evtx_bytes: int
    issues: list[str]


class LabRunPage(BaseModel):
    items: list[LabRun]
    total: int


def describe_run(raw: bytes, evtx: bytes | None) -> LabRun:
    try:
        # Windows PowerShell 5.1 writes a UTF-8 BOM. Preserve it in the stored bytes.
        obj = json.loads(raw.decode("utf-8-sig"), object_pairs_hook=unique_json_fields)
        json.dumps(obj, ensure_ascii=False, allow_nan=False).encode("utf-8")
        run = RunReport.model_validate(obj)
    except ValidationError as error:
        field = ".".join(str(part) for part in error.errors(include_input=False)[0]["loc"][:2])
        raise ValueError(f"Invalid M03 marker report. Check {field or 'run.json'}.") from error
    except (ValueError, RecursionError) as error:
        raise ValueError("Use a UTF-8 run.json with unique keys and finite values.") from error

    pre, execution, export = run.preflight, run.execution, run.export
    before, after, window = run.reset_before, run.reset_after, run.time_window_utc
    if any(phase and phase.run_id != run.run_id for phase in (pre, execution, export)):
        raise ValueError("The guest phase IDs must match the run ID.")
    if window and (not execution or (window.start, window.end) != (execution.started_utc, execution.ended_utc)
                   or datetime.fromisoformat(window.end) < datetime.fromisoformat(window.start)):
        raise ValueError("The guest UTC window must match the execution in chronological order.")
    if run.status == "COMPLETED" and (not all((pre, execution, export, window)) or evtx is None):
        raise ValueError("A completed run requires all guest phases and the matching sysmon.evtx.")

    digest = None
    if evtx is not None:
        if not evtx.startswith(b"ElfFile\x00") or evtx[4096:4104] != b"ElfChnk\x00":
            raise ValueError("The Sysmon file is missing the EVTX file or chunk signature.")
        artifacts = [item for item in run.artifacts if item.file.casefold() == "sysmon.evtx"]
        digest = hashlib.sha256(evtx).hexdigest()
        if not export or export.channel != CHANNEL or len(artifacts) != 1 or artifacts[0].bytes != len(evtx):
            raise ValueError("Expected one Sysmon channel export with the recorded byte count.")
        if not export.evtx_sha256 or digest != export.evtx_sha256.lower() or digest != artifacts[0].sha256.lower():
            raise ValueError("EVTX SHA-256 differs from the guest export or the host artifact.")

    issues = []
    if run.status != "COMPLETED":
        issues.append(f"Controller reported {run.status}. Check the original run record.")
    if run.errors:
        issues.append("The controller logged errors.")

    def reset_ok(reset: Reset | None) -> bool | None:
        return reset and reset.ok and reset.snapshot == run.environment.snapshot == "clean-baseline"

    if not reset_ok(before) or not reset_ok(after):
        issues.append("The clean baseline was not confirmed before and after the run.")
    checks = pre.checks if pre else {}
    passed = pre and pre.passed and all(checks.get(name) for name in CHECKS) and all(checks.values())
    if (run.contract or (pre and pre.config_sha256)) and (
        not checks.get("config_pinned") or not pre or (pre.config_sha256 or "").lower() != CONFIG_HASH
    ):
        issues.append("The recorded Sysmon configuration does not match the pinned XML.")
        if pre:
            passed = False
    if not passed:
        issues.append("One or more required preflight checks failed or are missing.")
    if not execution or execution.timed_out or execution.exit_code != 0 or execution.marker_files != [
        {"name": "run.txt", "content": run.run_id}
    ]:
        issues.append("The marker self-check did not confirm this run ID.")
    if not export or not export.export_ok or not export.event_count or not digest or not window or not window.flush_sec:
        issues.append("A nonempty capture with a flush interval is missing or unconfirmed.")
    return LabRun(
        run_id=run.run_id, imported_at=now(), status=run.status, manifest_id=run.manifest_id,
        environment=run.environment, reset_before=reset_ok(before), reset_after=reset_ok(after),
        preflight=passed, checks=checks, config_sha256=pre and pre.config_sha256, window=window,
        root_process_id=execution and execution.root_process_id, event_count=export and export.event_count,
        report_sha256=hashlib.sha256(raw).hexdigest(), evtx_sha256=digest, evtx_bytes=len(evtx or b""),
        issues=issues,
    )


class LabStore:
    def __init__(self, rules: RuleStore):
        self.rules = rules

    def save(self, report: bytes, evtx: bytes | None) -> tuple[LabRun, bool]:
        run = describe_run(report, evtx)
        with closing(self.rules.connect()) as db, db:
            db.execute("BEGIN IMMEDIATE")
            old = db.execute("SELECT summary FROM lab_runs WHERE run_id = ?", (run.run_id,)).fetchone()
            if old:
                existing = LabRun.model_validate_json(old["summary"])
                if (existing.report_sha256, existing.evtx_sha256) != (run.report_sha256, run.evtx_sha256):
                    raise RevisionConflict("This lab run ID already has different evidence. The original is unchanged.")
                return existing, False
            db.execute(
                """INSERT INTO lab_runs (run_id, imported_at, summary, report_sha256, report, evtx_sha256, evtx)
                   VALUES (?, ?, ?, ?, ?, ?, ?)""",
                (run.run_id, run.imported_at, run.model_dump_json(), run.report_sha256, report, run.evtx_sha256, evtx),
            )
            return run, True

    def list(self, offset: int, limit: int) -> LabRunPage:
        with closing(self.rules.connect()) as db:
            db.execute("BEGIN")
            total = db.execute("SELECT count(*) FROM lab_runs").fetchone()[0]
            rows = db.execute(
                "SELECT summary FROM lab_runs ORDER BY imported_at DESC, run_id DESC LIMIT ? OFFSET ?", (limit, offset),
            )
            return LabRunPage(items=[LabRun.model_validate_json(row[0]) for row in rows], total=total)

    def get(self, run_id: str) -> LabRun:
        with closing(self.rules.connect()) as db:
            row = db.execute("SELECT summary FROM lab_runs WHERE run_id = ?", (run_id,)).fetchone()
        if not row:
            raise RuleNotFound("Lab run not found.")
        return LabRun.model_validate_json(row[0])

    def original(self, run_id: str, filename: Literal["run.json", "sysmon.evtx"]) -> bytes:
        columns = "report, report_sha256" if filename == "run.json" else "evtx, evtx_sha256"
        with closing(self.rules.connect()) as db:
            row = db.execute(f"SELECT {columns} FROM lab_runs WHERE run_id = ?", (run_id,)).fetchone()
        if not row or row[0] is None:
            raise RuleNotFound("This file is unavailable for the selected lab run.")
        if hashlib.sha256(row[0]).hexdigest() != row[1]:
            raise RevisionConflict("Stored evidence fails its SHA-256 check.")
        return row[0]
