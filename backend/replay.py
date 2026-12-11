from hashlib import sha256
from pathlib import Path
from typing import Literal

from pydantic import AwareDatetime, BaseModel
from sigma.conditions import ConditionAND, ConditionFieldEqualsValueExpression, ConditionNOT, ConditionOR
from sigma.exceptions import SigmaError
from sigma.rule import SigmaRule
from sigma.types import SigmaString, SpecialChars

from .models import Outcome, RuleDetail, Validation
from .validation import load_yaml, validate_rule

FIXTURES = Path(__file__).resolve().parents[1] / "fixtures"
ENGINE_VERSION = "fixture-replay-v1"
DEMO_RULES = {
    1: ("All launches", "lab-inventory-all-launches.yml"),
    2: ("Downloads only", "lab-inventory-downloads.yml"),
}
MAX_FIELD_CHECKS = 32

Match = Literal["match", "no_match"]
Verdict = Literal["passed", "failed", "inconclusive"]
Operator = Literal["equals", "contains", "starts with", "ends with"]


class FixtureEvent(BaseModel):
    record_id: str
    timestamp: AwareDatetime
    provider: str
    event_id: int
    fields: dict[str, str]


class ReplayCase(BaseModel):
    id: str
    title: str
    expected: Match
    event: FixtureEvent


class FixtureDataset(BaseModel):
    id: str
    title: str
    cases: list[ReplayCase]


class ReplayDataset(FixtureDataset):
    sha256: str


class RevisionSource(BaseModel):
    revision_id: str
    number: int
    filename: str
    source_sha256: str
    yaml: str
    validation: Validation


class DemoRevision(RevisionSource):
    label: str


class ReplayDemo(BaseModel):
    dataset: ReplayDataset
    revisions: list[DemoRevision]


class FieldCheck(BaseModel):
    field: str
    operator: Operator
    expected: str
    observed: str
    matched: bool


class CaseResult(BaseModel):
    case_id: str
    observed: Match | None = None
    verdict: Verdict
    checks: list[FieldCheck]
    reason: str | None = None


class ReplayRun(BaseModel):
    revision_id: str
    revision_number: int
    source_sha256: str
    dataset_id: str
    dataset_sha256: str
    engine_version: str
    verdict: Verdict
    cases: list[CaseResult]


class ReplayUnsupported(ValueError):
    pass


def fixture_dataset() -> ReplayDataset:
    source = (FIXTURES / "replay" / "lab-inventory-v1.json").read_text(encoding="utf-8")
    inputs = FixtureDataset.model_validate_json(source)
    return ReplayDataset(**inputs.model_dump(), sha256=sha256(source.encode("utf-8")).hexdigest())


def demo_revision(number: int) -> DemoRevision:
    label, filename = DEMO_RULES[number]
    source = (FIXTURES / "rules" / filename).read_text(encoding="utf-8")
    return DemoRevision(
        label=label, revision_id=f"lab-inventory-demo:{number}", number=number, filename=filename,
        source_sha256=sha256(source.encode("utf-8")).hexdigest(), yaml=source, validation=validate_rule(source),
    )


def demo_setup() -> ReplayDemo:
    return ReplayDemo(dataset=fixture_dataset(), revisions=[demo_revision(number) for number in DEMO_RULES])


def saved_revision_source(rule: RuleDetail) -> RevisionSource:
    return RevisionSource(
        revision_id=rule.revision.id, number=rule.revision.number, filename=rule.filename,
        source_sha256=rule.sha256, yaml=rule.yaml, validation=validate_rule(rule.yaml),
    )


def literal_operation(value: SigmaString) -> tuple[Operator, str]:
    wildcard = SpecialChars.WILDCARD_MULTI
    match value.s:
        case []:
            return "equals", ""
        case [str(literal)]:
            return "equals", literal
        case [head, str(literal)] if head is wildcard:
            return "ends with", literal
        case [str(literal), tail] if tail is wildcard:
            return "starts with", literal
        case [head, str(literal), tail] if head is wildcard and tail is wildcard:
            return "contains", literal
        case _:
            raise ReplayUnsupported("This fixture replay supports literal strings with optional boundary wildcards.")


def evaluate(node: object, fields: dict[str, str], checks: list[FieldCheck]) -> bool:
    if isinstance(node, (ConditionAND, ConditionOR)) and node.args:
        results = [evaluate(child, fields, checks) for child in node.args]
        return all(results) if isinstance(node, ConditionAND) else any(results)
    if isinstance(node, ConditionNOT) and len(node.args) == 1:
        return not evaluate(node.args[0], fields, checks)
    if not isinstance(node, ConditionFieldEqualsValueExpression) or not isinstance(node.value, SigmaString):
        raise ReplayUnsupported("This fixture replay supports Boolean conditions on named string fields.")
    if len(checks) >= MAX_FIELD_CHECKS:
        raise ReplayUnsupported(f"This condition exceeds the {MAX_FIELD_CHECKS}-check limit for fixture replay.")
    if node.field not in fields:
        raise ReplayUnsupported(f"The fixture event does not include the field {node.field!r}.")

    operator, expected = literal_operation(node.value)
    observed = fields[node.field]
    actual_text, expected_text = observed.casefold(), expected.casefold()
    match operator:
        case "equals":
            matched = actual_text == expected_text
        case "contains":
            matched = expected_text in actual_text
        case "starts with":
            matched = actual_text.startswith(expected_text)
        case "ends with":
            matched = actual_text.endswith(expected_text)
    checks.append(FieldCheck(field=node.field, operator=operator, expected=expected, observed=observed, matched=matched))
    return matched


def replay(source: RevisionSource, dataset: ReplayDataset) -> ReplayRun:
    cases = []
    condition = None
    problem = "This revision is outside the Windows process creation validation profile."
    if source.validation.status == Outcome.ELIGIBLE:
        try:
            rule = SigmaRule.from_dict(load_yaml(source.yaml))
            condition = rule.detection.parsed_condition[0].parsed
            problem = "The rule does not have an evaluable condition."
        except (SigmaError, ValueError, TypeError, AttributeError, KeyError, IndexError):
            problem = "The rule could not be prepared for fixture replay."

    for case in dataset.cases:
        checks = []
        try:
            if condition is None:
                raise ReplayUnsupported(problem)
            observation: Match = "match" if evaluate(condition, case.event.fields, checks) else "no_match"
            cases.append(CaseResult(
                case_id=case.id, observed=observation, checks=checks,
                verdict="passed" if observation == case.expected else "failed",
            ))
        except ReplayUnsupported as error:
            cases.append(CaseResult(case_id=case.id, verdict="inconclusive", checks=checks, reason=str(error)))

    verdicts = {case.verdict for case in cases}
    verdict: Verdict = "passed"
    if not verdicts or "inconclusive" in verdicts:
        verdict = "inconclusive"
    elif "failed" in verdicts:
        verdict = "failed"
    return ReplayRun(
        revision_id=source.revision_id, revision_number=source.number, source_sha256=source.source_sha256,
        dataset_id=dataset.id, dataset_sha256=dataset.sha256, engine_version=ENGINE_VERSION, verdict=verdict, cases=cases,
    )
