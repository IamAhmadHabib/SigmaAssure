from datetime import date
from enum import StrEnum
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator

MAX_YAML_BYTES = 64 * 1024
PROFILE_VERSION = "windows-process-creation-v1"


class Outcome(StrEnum):
    ELIGIBLE = "eligible"
    EXCLUDED = "excluded"
    INVALID = "invalid"


class Check(StrEnum):
    PASS = "pass"
    FAIL = "fail"
    UNSUPPORTED = "unsupported"
    NOT_RUN = "not_run"


class RuleOrigin(StrEnum):
    IMPORTED = "imported"
    AUTHORED = "authored"


class RuleInput(BaseModel):
    model_config = ConfigDict(extra="forbid")

    filename: str = Field(min_length=5, max_length=180)
    yaml: str = Field(max_length=MAX_YAML_BYTES)

    @field_validator("filename")
    @classmethod
    def yaml_filename(cls, value: str) -> str:
        if (value != value.strip()
                or not value.lower().endswith((".yml", ".yaml"))
                or any(ord(char) < 32 or char in "/\\" for char in value)):
            raise ValueError("Use a .yml or .yaml filename without a path.")
        return value

    @field_validator("yaml")
    @classmethod
    def utf8_content(cls, value: str) -> str:
        try:
            size = len(value.encode("utf-8"))
        except UnicodeEncodeError as exc:
            raise ValueError("Rule content must be valid UTF-8.") from exc
        if size > MAX_YAML_BYTES:
            raise ValueError("Rule content must be at most 64 KiB.")
        return value


class NewRuleInput(RuleInput):
    request_id: UUID | None = None


class RevisionInput(RuleInput):
    base_revision_id: UUID


class Diagnostic(BaseModel):
    code: str
    message: str
    line: int | None = None


class Validation(BaseModel):
    status: Outcome
    yaml_check: Check
    sigma_check: Check
    profile_check: Check
    profile_version: str = PROFILE_VERSION
    title: str | None = None
    sigma_id: str | None = None
    product: str | None = None
    category: str | None = None
    level: str | None = None
    condition: str | None = None
    diagnostics: list[Diagnostic] = Field(default_factory=list)


class RevisionIdentity(BaseModel):
    id: str
    number: int
    saved_at: str


class RevisionSummary(RevisionIdentity):
    filename: str
    sha256: str
    status: Outcome


class RevisionPage(BaseModel):
    items: list[RevisionSummary]
    total: int


class RuleSummary(BaseModel):
    id: str
    filename: str
    sha256: str
    imported_at: str
    origin: RuleOrigin
    revision: RevisionIdentity
    validation: Validation


class RuleDetail(RuleSummary):
    yaml: str


class RuleWrite(BaseModel):
    created: bool
    rule: RuleDetail


class Counts(BaseModel):
    total: int
    eligible: int
    excluded: int
    invalid: int


class RuleActivityDay(BaseModel):
    date: date
    count: int


class RulePage(BaseModel):
    items: list[RuleSummary]
    counts: Counts
    matches: int
    activity: list[RuleActivityDay]
