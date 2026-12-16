import re
from collections import defaultdict
from functools import cache
from pathlib import Path
from typing import Literal

from pydantic import BaseModel, Field, ValidationError

from .models import Check, Validation
from .validation import parse_and_validate

# Windows Sysmon Process Create fields in the pinned SigmaHQ logsource guide.
EVENT_DATA_FIELDS = (
    "RuleName", "UtcTime", "ProcessGuid", "ProcessId", "Image", "FileVersion", "Description",
    "Product", "Company", "OriginalFileName", "CommandLine", "CurrentDirectory", "User",
    "LogonGuid", "LogonId", "TerminalSessionId", "IntegrityLevel", "Hashes", "ParentProcessGuid",
    "ParentProcessId", "ParentImage", "ParentCommandLine", "ParentUser",
)
SYSMON_PATHS = {
    **{field: f"EventData/Data[@Name='{field}']" for field in EVENT_DATA_FIELDS},
    "EventID": "System/EventID",
    "Channel": "System/Channel",
    "Computer": "System/Computer",
}
SYSMON_FIELD_CASE = {name.casefold(): name for name in SYSMON_PATHS}
TECHNIQUE_TAG = re.compile(r"t[0-9]{4}(?:\.[0-9]{3})?\Z")
ATTACK_CATALOG = Path(__file__).with_name("reference") / "enterprise-attack.json"


class FieldMapping(BaseModel):
    field: str
    selectors: list[str]
    path: str | None = None
    suggested_field: str | None = None


class MappingReview(BaseModel):
    mapping_id: str = "sysmon-process-create-v1"
    channel: str = "Microsoft-Windows-Sysmon/Operational"
    event_id: int = 1
    fields: list[FieldMapping] = Field(default_factory=list)
    keyword_selectors: list[str] = Field(default_factory=list)
    reason: str | None = None


class CatalogEntry(BaseModel):
    kind: Literal["technique", "subtechnique", "tactic"]
    name: str
    state: Literal["active", "revoked", "deprecated"]


class AttackCatalog(BaseModel):
    version: str
    entries: dict[str, CatalogEntry]


class AttackTag(BaseModel):
    tag: str
    state: Literal["active", "revoked", "deprecated", "unknown", "invalid_format", "unchecked"]
    kind: Literal["technique", "subtechnique", "tactic"] | None = None
    name: str | None = None
    suggested_tag: str | None = None


class AttackReview(BaseModel):
    version: str | None = None
    tags: list[AttackTag] = Field(default_factory=list)
    reason: str | None = None


class RuleReview(BaseModel):
    mapping: MappingReview
    attack: AttackReview


class RulePreview(Validation):
    review: RuleReview


def preview_rule(source: str) -> RulePreview:
    document, validation = parse_and_validate(source)
    review = RuleReview(mapping=review_mapping(document, validation), attack=review_tags(document))
    return RulePreview(**validation.model_dump(), review=review)


def review_mapping(document: object, validation: Validation) -> MappingReview:
    if validation.sigma_check != Check.PASS or not isinstance(document, dict):
        return MappingReview(reason="Field mapping needs a valid standalone Sigma rule.")
    logsource = document["logsource"]
    if (
        logsource.get("product") != "windows"
        or logsource.get("category") != "process_creation"
        or logsource.get("service") not in (None, "sysmon")
        or document.get("taxonomy", "sigma") != "sigma"
    ):
        return MappingReview(reason="This mapping applies to Windows process creation in the default Sigma taxonomy.")

    used_in: dict[str, set[str]] = defaultdict(set)
    keyword_selectors = set()
    for selector, value in document["detection"].items():
        if selector in {"condition", "timeframe"}:
            continue
        parts = value if isinstance(value, list) else [value]
        for part in parts:
            if not isinstance(part, dict):
                keyword_selectors.add(selector)
                continue
            for field in part:
                used_in[field.partition("|")[0]].add(selector)

    return MappingReview(
        fields=[map_field(field, sorted(used_in[field])) for field in sorted(used_in, key=str.casefold)],
        keyword_selectors=sorted(keyword_selectors),
    )


def map_field(field: str, selectors: list[str]) -> FieldMapping:
    path = SYSMON_PATHS.get(field)
    return FieldMapping(
        field=field, selectors=selectors, path=path,
        suggested_field=None if path else SYSMON_FIELD_CASE.get(field.casefold()),
    )


@cache
def attack_catalog() -> AttackCatalog:
    return AttackCatalog.model_validate_json(ATTACK_CATALOG.read_bytes())


def review_tags(document: object) -> AttackReview:
    try:
        catalog = attack_catalog()
    except (OSError, ValidationError):
        return AttackReview(reason="The local ATT&CK catalog is unavailable.")
    if not isinstance(document, dict):
        return AttackReview(version=catalog.version, reason="ATT&CK review needs a YAML rule mapping.")
    tags = document.get("tags", [])
    if not isinstance(tags, list) or not all(isinstance(tag, str) for tag in tags):
        return AttackReview(version=catalog.version, reason="Provide ATT&CK tags in a YAML list of strings.")

    return AttackReview(
        version=catalog.version,
        tags=[review_tag(tag, catalog) for tag in dict.fromkeys(tags) if tag.lower().startswith("attack.")],
    )


def review_tag(tag: str, catalog: AttackCatalog) -> AttackTag:
    normalized = tag.lower()
    key = normalized.removeprefix("attack.")
    entry = catalog.entries.get(key)
    is_technique = bool(TECHNIQUE_TAG.fullmatch(key))
    if (entry or is_technique) and normalized != tag:
        return AttackTag(tag=tag, state="invalid_format", suggested_tag=normalized)
    if entry:
        return AttackTag(tag=tag, state=entry.state, kind=entry.kind, name=entry.name)
    if is_technique:
        kind = "subtechnique" if "." in key else "technique"
        return AttackTag(tag=tag, state="unknown", kind=kind)
    if key.startswith("t"):
        return AttackTag(tag=tag, state="invalid_format")
    return AttackTag(tag=tag, state="unchecked")
