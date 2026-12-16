"""Exact-revision evidence for locally supplied Sysmon Process Create records."""

import base64
import binascii
import hashlib
import json
import re
import subprocess
from dataclasses import dataclass
from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from .chainsaw_compat import COMPATIBILITY_VERSION
from .matcher import GLOBAL_ARGS, HUNT_ARGS, LINT_ARGS, LOADED_RULE_COUNT, RULE_REJECTED, MatcherBusy, PinnedMatcher
from .models import SHA256, Check, MatcherAdaptation
from .store import RevisionSource

RUN_CONTRACT = "chainsaw-sysmon-json-v1"
MAX_EVENT_BYTES = 1024 * 1024
MAX_EVENT_COUNT = 1_000
MAX_BASE64_LENGTH = 4 * ((MAX_EVENT_BYTES + 2) // 3)
MAX_RUN_REQUEST_BYTES = MAX_BASE64_LENGTH + 4096
MAPPING_SHA256 = "d0c96b607ad8c10a9806b70a64a3cbd8f39c262bd155669481c67e0b3886a3af"
PROVIDER = "Microsoft-Windows-Sysmon"
CHANNEL = "Microsoft-Windows-Sysmon/Operational"
TIMESTAMP = re.compile(
    r"^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,9})?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$"
)
HUNT_TOTALS = re.compile(r"^\[\+\] (\d+) Detections found on (\d+) documents$", re.MULTILINE)
HUNT_COMMAND = ["chainsaw.exe", *GLOBAL_ARGS, *HUNT_ARGS]
LINT_COMMAND = ["chainsaw.exe", *GLOBAL_ARGS, *LINT_ARGS]
RunState = Literal["running", "finished", "interrupted"]
Role = Literal["baseline", "candidate"]
ResultState = Literal["completed", "skipped", "failed"]


class InvalidEventInput(ValueError):
    pass


class DetectionRunInput(BaseModel):
    model_config = ConfigDict(extra="forbid")

    request_id: UUID
    baseline_revision_id: UUID
    candidate_revision_id: UUID | None = None
    filename: str = Field(min_length=6, max_length=180)
    events_base64: str = Field(min_length=4, max_length=MAX_BASE64_LENGTH)

    @field_validator("filename")
    @classmethod
    def json_filename(cls, value: str) -> str:
        if (value != value.strip() or not value.lower().endswith(".json")
                or any(ord(char) < 32 or char in "/\\" for char in value)):
            raise ValueError("Use a .json filename without a path.")
        return value

    @model_validator(mode="after")
    def distinct_revisions(self):
        if self.baseline_revision_id == self.candidate_revision_id:
            raise ValueError("Choose two different saved revisions for a comparison.")
        return self


class EventRecord(BaseModel):
    row: int
    computer: str
    channel: str
    record_id: str
    timestamp: str


class EventInputRef(BaseModel):
    filename: str
    sha256: SHA256
    byte_count: int
    event_count: int
    attribution: Literal["unattributed"] = "unattributed"


class RunMatcher(BaseModel):
    version: str
    binary_sha256: SHA256
    mapping_sha256: SHA256
    expected_mapping_sha256: SHA256 = MAPPING_SHA256
    compatibility_version: str | None = None

    @classmethod
    def snapshot(cls, matcher: PinnedMatcher):
        return cls(
            version=matcher.profile.version, binary_sha256=matcher.profile.binary_sha256,
            mapping_sha256=hashlib.sha256(matcher.mapping).hexdigest(),
            compatibility_version=COMPATIBILITY_VERSION,
        )


class RunRevisionRef(BaseModel):
    role: Role
    rule_id: UUID
    revision_id: UUID
    revision_number: int
    filename: str
    title: str
    sha256: SHA256

    @classmethod
    def snapshot(cls, target: RevisionSource, role: Role):
        return cls(
            role=role, rule_id=target.rule_id, revision_id=target.revision_id, revision_number=target.number,
            title=target.validation.title or target.filename, filename=target.filename, sha256=target.sha256,
        )


class DetectionResult(BaseModel):
    state: ResultState
    code: str
    message: str
    loaded_rules: int | None = None
    exit_code: int | None = None
    commands: list[list[str]] = Field(default_factory=list)
    stdout_sha256: SHA256 | None = None
    matches: list[EventRecord] | None = None
    adaptation: MatcherAdaptation | None = None


class RunRevision(RunRevisionRef):
    result: DetectionResult | None = None


class MatchDifference(BaseModel):
    retained: list[int]
    gained: list[int]
    lost: list[int]


class DetectionRunSummary(BaseModel):
    id: UUID
    state: RunState
    created_at: str
    finished_at: str | None
    inputs: EventInputRef
    baseline: RunRevisionRef
    candidate: RunRevisionRef | None = None


class DetectionRun(DetectionRunSummary):
    contract: str
    matcher: RunMatcher
    revisions: list[RunRevision]
    difference: MatchDifference | None = None


class DetectionRunPage(BaseModel):
    items: list[DetectionRunSummary]
    total: int


@dataclass(frozen=True)
class EventDocument:
    content: bytes
    sha256: str
    records: dict[tuple[str, str, int], tuple[EventRecord, dict]]


def unique_json_fields(pairs: list[tuple[str, object]]) -> dict:
    content = dict(pairs)
    if len(content) != len(pairs):
        raise ValueError("Duplicate JSON member.")
    return content


def event_identity(system: dict) -> tuple[str, str, int]:
    return (system["Computer"].casefold(), system["Channel"], system["EventRecordID"])


def read_events(encoded: str) -> EventDocument:
    try:
        content = base64.b64decode(encoded, validate=True)
    except (binascii.Error, ValueError) as exc:
        raise InvalidEventInput("The event upload must contain valid Base64 bytes.") from exc
    if not 0 < len(content) <= MAX_EVENT_BYTES:
        raise InvalidEventInput("Choose a JSON file of at most 1 MiB.")
    try:
        documents = json.loads(content.decode("utf-8"), object_pairs_hook=unique_json_fields)
        # Reject non-finite numbers and invalid Unicode escapes before passing the original bytes to Chainsaw.
        json.dumps(documents, ensure_ascii=False, allow_nan=False).encode("utf-8")
    except (ValueError, RecursionError) as exc:
        raise InvalidEventInput("Use valid UTF-8 JSON with unique object keys and finite values.") from exc
    if not isinstance(documents, list) or not 0 < len(documents) <= MAX_EVENT_COUNT:
        raise InvalidEventInput("Provide a JSON array of 1 to 1,000 Sysmon Process Create records.")

    records = {}
    for row, document in enumerate(documents, 1):
        try:
            event = document["Event"]
            system = event["System"]
            event_id, record_id = system["EventID"], system["EventRecordID"]
            computer, timestamp = system["Computer"], system["TimeCreated"]
            if (system["Provider"] != PROVIDER or system["Channel"] != CHANNEL
                    or type(event_id) is not int or event_id != 1 or not isinstance(event["EventData"], dict)):
                raise ValueError
            if (type(record_id) is not int or not 1 <= record_id < 2**64
                    or not isinstance(computer, str) or not computer.strip() or len(computer) > 253
                    or any(ord(char) < 32 for char in computer)
                    or not isinstance(timestamp, str) or not TIMESTAMP.fullmatch(timestamp)):
                raise ValueError
            datetime.fromisoformat(timestamp)
        except (KeyError, TypeError, ValueError) as exc:
            raise InvalidEventInput(
                f"Record {row} needs Sysmon Event ID 1, computer, record ID, timestamp and EventData."
            ) from exc
        key = event_identity(system)
        if key in records:
            raise InvalidEventInput(f"Record {row} repeats a computer, channel and record ID in this file.")
        records[key] = (
            EventRecord(row=row, computer=computer, channel=CHANNEL, record_id=str(record_id), timestamp=timestamp),
            document,
        )
    return EventDocument(content, hashlib.sha256(content).hexdigest(), records)


def extract_matches(
    process: subprocess.CompletedProcess[str], events: EventDocument, sigma_id: str | None,
) -> list[EventRecord]:
    total = HUNT_TOTALS.search(process.stderr)
    if not total:
        raise ValueError("Missing matcher completion totals.")
    hits = json.loads(process.stdout)
    if not isinstance(hits, list) or (int(total[1]), int(total[2])) != (len(hits), len(hits)):
        raise ValueError("Matcher totals disagree with the JSON results.")
    matches: dict[int, EventRecord] = {}
    for hit in hits:
        document = hit["document"]
        if (hit["kind"] != "individual" or hit["source"] != "sigma" or hit["group"] != "Sysmon Process Create"
                or document["kind"] != "json" or document["path"] != "events.json"
                or (sigma_id and str(hit.get("id", "")).lower() != sigma_id.lower())):
            raise ValueError("Unexpected matcher result identity.")
        data = document["data"]
        record, original = events.records[event_identity(data["Event"]["System"])]
        if data != original or record.row in matches:
            raise ValueError("Matcher result cannot be joined uniquely to the input.")
        matches[record.row] = record
    return [matches[row] for row in sorted(matches)]


def run_revision(
    matcher: PinnedMatcher, snapshot: RunMatcher, target: RevisionSource, events: EventDocument,
) -> DetectionResult:
    def failed(code: str, message: str, **details) -> DetectionResult:
        return DetectionResult(state="failed", code=code, message=message, **details)

    source, validation = target.yaml.encode("utf-8"), target.validation
    if hashlib.sha256(source).hexdigest() != target.sha256:
        return failed("source_hash_mismatch", "The saved source differs from its recorded SHA-256.")
    if validation.yaml_check != Check.PASS or validation.sigma_check != Check.PASS:
        return DetectionResult(state="skipped", code="sigma_not_validated",
                               message="This revision needs a successful YAML and Sigma structure check.")
    if ((validation.product, validation.category) != ("windows", "process_creation")
            or any(issue.code in {"logsource", "taxonomy"} for issue in validation.diagnostics)):
        return DetectionResult(state="skipped", code="logsource_out_of_scope",
                               message="This run accepts default-taxonomy Windows Sysmon Process Create rules.")
    if snapshot.mapping_sha256 != snapshot.expected_mapping_sha256:
        return failed("mapping_hash_mismatch", "The local mapping differs from the pinned SHA-256.")
    availability = matcher.availability()
    if not availability.available:
        return failed("matcher_unavailable", availability.reason or "Install the pinned Chainsaw executable.")
    try:
        execution = matcher.hunt(source, events.content, wait_seconds=2)
    except MatcherBusy as exc:
        return failed("matcher_busy", str(exc))
    except subprocess.TimeoutExpired:
        return failed("matcher_timeout", "Chainsaw reached its time limit.", commands=[HUNT_COMMAND])
    except OSError:
        return failed("matcher_process_error", "The host could not prepare or run the Chainsaw command.")

    process = execution.process
    loaded = LOADED_RULE_COUNT.search(process.stderr)
    loaded_rules = int(loaded[1]) if loaded else None
    commands = [HUNT_COMMAND]
    if execution.adaptation:
        commands.extend((LINT_COMMAND, HUNT_COMMAND))
    if execution.lint_attempted:
        commands.append(LINT_COMMAND)
    evidence = dict(
        exit_code=process.returncode, loaded_rules=loaded_rules, commands=commands,
        stdout_sha256=hashlib.sha256(process.stdout.encode("utf-8")).hexdigest(),
        adaptation=execution.adaptation,
    )
    if process.returncode == 1 and RULE_REJECTED in process.stderr:
        reason = execution.rejection or "Chainsaw reported zero loaded detections for this revision."
        return DetectionResult(state="skipped", code="matcher_rejected_rule", message=reason,
                               **{**evidence, "loaded_rules": 0})
    if process.returncode != 0:
        return failed("matcher_execution_failed", f"Chainsaw exited with code {process.returncode}.", **evidence)
    if loaded_rules != 1:
        return failed("target_load_unverified", "Chainsaw needs to confirm one loaded detection for this revision.", **evidence)
    try:
        matches = extract_matches(process, events, validation.sigma_id)
    except (ValueError, KeyError, TypeError, AttributeError, RecursionError):
        return failed("matcher_evidence_invalid", "Chainsaw output could not be verified against the uploaded events.", **evidence)
    return DetectionResult(
        state="completed", code="match_complete",
        message=("Chainsaw loaded a compatible form of the saved rule and completed the event scan."
                 if execution.adaptation else "Chainsaw loaded the revision and completed the event scan."),
        matches=matches, **evidence,
    )


def match_difference(revisions: list[RunRevision]) -> MatchDifference | None:
    if len(revisions) != 2:
        return None
    baseline, candidate = (revision.result for revision in revisions)
    if baseline is None or baseline.matches is None or candidate is None or candidate.matches is None:
        return None
    before = {match.row for match in baseline.matches}
    after = {match.row for match in candidate.matches}
    return MatchDifference(retained=sorted(before & after), gained=sorted(after - before), lost=sorted(before - after))
