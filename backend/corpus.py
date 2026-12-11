from uuid import UUID

from pydantic import ValidationError

from .models import CorpusInput, CorpusMetadata, CorpusOutcome, CorpusReport, Diagnostic, Outcome, RuleInput
from .store import CorpusCandidate, RuleStore
from .validation import parse_and_validate


def import_corpus(store: RuleStore, payload: CorpusInput) -> CorpusReport:
    candidates: list[CorpusCandidate] = []
    outcomes: dict[str, CorpusOutcome] = {}
    commit = payload.reported_commit.lower() if payload.reported_commit else None
    for path, yaml in payload.files.items():
        try:
            rule = rule_input(path, yaml)
        except ValueError as exc:
            outcomes[path] = CorpusOutcome(
                path=path, status=Outcome.INVALID,
                diagnostics=[Diagnostic(code="file_input", message=str(exc))],
            )
            continue
        document, validation = parse_and_validate(rule.yaml)
        candidates.append((path, rule, validation, corpus_metadata(document)))

    if candidates:
        outcomes.update((row.path, row) for row in store.import_corpus(candidates, commit))
    return CorpusReport(reported_commit=commit, items=[outcomes[path] for path in payload.files])


def rule_input(path: str, yaml: str) -> RuleInput:
    if (len(path) > 1024 or any(char in path for char in "\\:")
            or any(ord(char) < 32 or ord(char) == 127 for char in path)
            or any(part in {"", ".", ".."} for part in path.split("/"))):
        raise ValueError("Use a folder-relative path with no empty or parent segments.")
    try:
        return RuleInput(filename=path.rsplit("/", 1)[-1], yaml=yaml)
    except ValidationError as exc:
        message = exc.errors(include_input=False)[0]["msg"].removeprefix("Value error, ")
        raise ValueError(message) from exc


def corpus_metadata(document: object) -> CorpusMetadata:
    if not isinstance(document, dict):
        return CorpusMetadata()
    sigma_id = document.get("id")
    try:
        normalized_id = str(UUID(sigma_id)) if isinstance(sigma_id, str) else None
    except ValueError:
        normalized_id = None
    logsource = document.get("logsource")
    tags = document.get("tags")
    status = document.get("status")
    return CorpusMetadata(
        sigma_id=normalized_id,
        rule_status=status if isinstance(status, str) else None,
        logsource={key: value for key, value in logsource.items() if isinstance(value, str)}
        if isinstance(logsource, dict) else {},
        tags=[tag for tag in tags if isinstance(tag, str)] if isinstance(tags, list) else [],
    )
