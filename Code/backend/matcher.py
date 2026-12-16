import hashlib
import json
import os
import re
import subprocess
from concurrent.futures import ThreadPoolExecutor
from dataclasses import dataclass
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import BoundedSemaphore

from .models import Check, MatcherAssessment, MatcherAvailability, MatcherLoadState, MatcherProfile
from .store import RevisionSource, RuleStore, now

ROOT = Path(__file__).resolve().parents[1]
PINNED_VERSION = "2.16.5"
PINNED_BINARY_SHA256 = "d500ff7325ecb6a12ee8cf1e3717d232ba5a522ea0473a4931381b7efbff8ec6"
DEFAULT_EXECUTABLE = ROOT.parent / "data/tools/chainsaw/chainsaw.exe"
PROBE_MAPPING = ROOT / "fixtures/matcher/sysmon-process-create.yml"
PROBE_EVENTS = ROOT / "fixtures/matcher/sysmon-process-create.json"
PROBE_CONTRACT = "chainsaw-sysmon-json-load-v2"
MAX_WORKERS = 4
PROBE_TIMEOUT_SECONDS = 8
LINT_TIMEOUT_SECONDS = 3
GLOBAL_ARGS = ("--no-banner", "--num-threads", "1")
HUNT_ARGS = ("hunt", "events.json", "--sigma", "rule.yml", "--mapping", "mapping.yml", "--json")
LINT_ARGS = ("lint", "--kind", "sigma", "rule.yml")
LOADED_RULE_COUNT = re.compile(r"^\[\+\] Loaded ([1-9][0-9]*) detection rules$", re.MULTILINE)
RULE_REJECTED = "No valid detection rules were found in the provided paths"
LINT_REASON = re.compile(r"^\[!\] [^:\n]*: (.+)$", re.MULTILINE)
ANSI_COLOR = re.compile(r"\x1b\[[0-9;]*m")


class MatcherUnavailable(RuntimeError):
    pass


class MatcherBusy(RuntimeError):
    pass


@dataclass(frozen=True)
class HuntExecution:
    process: subprocess.CompletedProcess[str]
    rejection: str | None = None
    lint_attempted: bool = False


class PinnedMatcher:
    def __init__(self, executable: Path | None = None):
        self.executable = (executable or Path(os.environ.get("SIGMAASSURE_CHAINSAW", DEFAULT_EXECUTABLE))).resolve()
        self.slots = BoundedSemaphore(MAX_WORKERS)
        self.mapping = PROBE_MAPPING.read_bytes()
        self.events = PROBE_EVENTS.read_bytes()
        mapping_hash = hashlib.sha256(self.mapping).hexdigest()
        fixture_hash = hashlib.sha256(self.events).hexdigest()
        identity = ":".join((PROBE_CONTRACT, PINNED_VERSION, PINNED_BINARY_SHA256, mapping_hash, fixture_hash))
        self.profile = MatcherProfile(
            version=PINNED_VERSION, binary_sha256=PINNED_BINARY_SHA256,
            mapping_sha256=mapping_hash, fixture_sha256=fixture_hash,
            fingerprint=hashlib.sha256(identity.encode("ascii")).hexdigest(),
        )

    def availability(self) -> MatcherAvailability:
        try:
            with self.executable.open("rb") as binary:
                actual = hashlib.file_digest(binary, "sha256").hexdigest()
        except OSError:
            return MatcherAvailability(
                profile=self.profile, available=False, reason="Install the pinned Chainsaw executable on this host.",
            )
        if actual != self.profile.binary_sha256:
            return MatcherAvailability(
                profile=self.profile, available=False, reason="The local Chainsaw executable does not match the pinned SHA-256.",
            )
        return MatcherAvailability(profile=self.profile, available=True)

    def assess(self, store: RuleStore, revision_ids: list[str]) -> list[MatcherAssessment]:
        targets = store.revision_sources_by_id(revision_ids)
        available = self.availability()
        if not available.available:
            raise MatcherUnavailable(available.reason)
        fingerprint = self.profile.fingerprint
        recorded = store.matcher_assessments(revision_ids, fingerprint)
        pending = [target for target in targets
                   if target.revision_id not in recorded or recorded[target.revision_id].state == MatcherLoadState.ERROR]
        if pending:
            with ThreadPoolExecutor(max_workers=min(MAX_WORKERS, len(pending))) as workers:
                results = list(workers.map(self.check, pending))
            store.record_matcher_assessments(results)
            recorded = store.matcher_assessments(revision_ids, fingerprint)
        return [recorded[revision_id] for revision_id in revision_ids]

    def check(self, target: RevisionSource) -> MatcherAssessment:
        def result(
            state: MatcherLoadState, code: str, message: str, *,
            loaded_rules: int | None = None, probe_matches: int | None = None,
        ) -> MatcherAssessment:
            return MatcherAssessment(
                revision_id=target.revision_id, source_sha256=target.sha256, profile=self.profile, checked_at=now(),
                state=state, code=code, message=message, loaded_rules=loaded_rules, probe_matches=probe_matches,
            )

        validation = target.validation
        source = target.yaml.encode("utf-8")
        if hashlib.sha256(source).hexdigest() != target.sha256:
            return result(MatcherLoadState.ERROR, "source_hash_mismatch", "The saved bytes do not match the revision hash.")
        if validation.yaml_check != Check.PASS or validation.sigma_check != Check.PASS:
            return result(MatcherLoadState.SKIPPED, "sigma_not_validated", "This revision has no successful YAML and Sigma structure check.")
        if ((validation.product, validation.category) != ("windows", "process_creation")
                or any(issue.code in {"logsource", "taxonomy"} for issue in validation.diagnostics)):
            return result(MatcherLoadState.SKIPPED, "fixture_out_of_scope", "The probe covers default-taxonomy Windows Sysmon Process Create rules.")

        try:
            run, rejection = self.run_probe(source)
        except subprocess.TimeoutExpired:
            return result(MatcherLoadState.ERROR, "matcher_timeout", "The Chainsaw load check reached its time limit.")
        except OSError:
            return result(MatcherLoadState.ERROR, "matcher_process_error", "The host could not run the pinned Chainsaw probe.")
        if run.returncode == 1 and RULE_REJECTED in run.stderr:
            message = "Chainsaw rejected this revision. " + rejection if rejection else "Chainsaw reported no valid detection rules for this revision."
            return result(MatcherLoadState.SKIPPED, "matcher_rejected_rule", message)
        if run.returncode != 0:
            return result(MatcherLoadState.ERROR, "matcher_probe_failed", f"The Chainsaw probe exited with code {run.returncode}.")
        loaded = LOADED_RULE_COUNT.search(run.stderr)
        try:
            matches = json.loads(run.stdout)
        except json.JSONDecodeError:
            matches = None
        if not loaded or not isinstance(matches, list):
            return result(MatcherLoadState.ERROR, "matcher_evidence_missing", "Chainsaw did not return the expected load and probe evidence.")
        return result(
            MatcherLoadState.LOADED, "matcher_loaded", "Chainsaw loaded the saved revision and completed the benign probe.",
            loaded_rules=int(loaded[1]), probe_matches=len(matches),
        )

    def run_probe(self, source: bytes) -> tuple[subprocess.CompletedProcess[str], str | None]:
        evidence = self.hunt(source, self.events)
        return evidence.process, evidence.rejection

    def hunt(self, source: bytes, events: bytes, *, wait_seconds: int | None = None) -> HuntExecution:
        if not self.slots.acquire(timeout=wait_seconds):
            raise MatcherBusy("All local matcher slots are busy. Start another run when a slot is free.")
        try:
            with TemporaryDirectory(prefix="sigmaassure-matcher-") as directory:
                work = Path(directory)
                (work / "rule.yml").write_bytes(source)
                (work / "mapping.yml").write_bytes(self.mapping)
                (work / "events.json").write_bytes(events)
                process = self.run_cli(work, HUNT_ARGS, PROBE_TIMEOUT_SECONDS)
                if process.returncode != 1 or RULE_REJECTED not in process.stderr:
                    return HuntExecution(process)
                reason = None
                try:
                    lint = self.run_cli(work, LINT_ARGS, LINT_TIMEOUT_SECONDS)
                    match = LINT_REASON.search(ANSI_COLOR.sub("", lint.stderr))
                    if match:
                        reason = match[1].strip()[:260]
                except (OSError, subprocess.TimeoutExpired):
                    pass
                return HuntExecution(process, reason, lint_attempted=True)
        finally:
            self.slots.release()

    def run_cli(self, directory: Path, args: tuple[str, ...], timeout: int) -> subprocess.CompletedProcess[str]:
        return subprocess.run(
            [str(self.executable), *GLOBAL_ARGS, *args],
            cwd=directory, capture_output=True, text=True, encoding="utf-8", errors="replace",
            timeout=timeout, check=False, creationflags=subprocess.CREATE_NO_WINDOW if os.name == "nt" else 0,
        )
