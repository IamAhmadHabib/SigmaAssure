from datetime import date
from enum import StrEnum
from typing import Annotated, Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator

MAX_YAML_BYTES = 64 * 1024
CORPUS_BATCH_SIZE = 24
PROFILE_VERSION = "windows-process-creation-v4"
SHA256 = Annotated[str, Field(pattern=r"^[0-9a-f]{64}$")]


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


class RuleLevel(StrEnum):
    INFORMATIONAL = "informational"
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    CRITICAL = "critical"


class RuleSort(StrEnum):
    UPDATED = "updated"
    OLDEST = "oldest"
    TITLE = "title"
    TITLE_DESC = "title_desc"
    REVISIONS = "revisions"


class RuleFilters(BaseModel):
    q: str = Field(default="", max_length=180)
    status: Outcome | None = None
    origin: RuleOrigin | None = None
    level: RuleLevel | None = None
    high_severity: bool = False
    platform: str | None = Field(default=None, max_length=64)
    sigma_status: str | None = Field(default=None, max_length=64)
    attack_tag: str | None = Field(default=None, max_length=80)
    starred: bool = False
    needs_attention: bool = False
    created_on: date | None = None
    sort: RuleSort = RuleSort.UPDATED
    limit: int = Field(default=30, ge=1, le=100)
    offset: int = Field(default=0, ge=0, le=2_147_483_647)
    activity_days: int = Field(default=14, ge=1, le=30)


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


class DuplicateInput(BaseModel):
    model_config = ConfigDict(extra="forbid")
    request_id: UUID


class DeleteRulesInput(BaseModel):
    model_config = ConfigDict(extra="forbid")
    base_revisions: dict[UUID, UUID] = Field(
        min_length=1, max_length=100,
        description="Each selected rule UUID mapped to its current revision UUID.",
    )


class DeleteAllInput(BaseModel):
    model_config = ConfigDict(extra="forbid")
    fingerprint: str = Field(pattern=r"^[0-9a-f]{64}$")


class LibraryDeletionSnapshot(DeleteAllInput):
    total: int


class StarState(BaseModel):
    model_config = ConfigDict(extra="forbid")
    starred: bool = Field(strict=True)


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


class RuleDisplayMetadata(BaseModel):
    platform: str | None = None
    sigma_status: str | None = None
    attack_tags: list[str] = Field(default_factory=list)


class RuleSummary(BaseModel):
    id: str
    filename: str
    sha256: str
    imported_at: str
    origin: RuleOrigin
    starred: bool = False
    revision: RevisionIdentity
    validation: Validation
    metadata: RuleDisplayMetadata = Field(default_factory=RuleDisplayMetadata)


class RuleDerivation(BaseModel):
    rule_id: str
    revision_id: str
    revision_number: int


class RuleDetail(RuleSummary):
    yaml: str
    saved_validation: Validation | None = None
    derived_from: RuleDerivation | None = None
    deleted_at: str | None = None


class RuleWrite(BaseModel):
    created: bool
    rule: RuleDetail
    restored: bool = False


class CorpusInput(BaseModel):
    model_config = ConfigDict(extra="forbid")
    files: dict[str, str] = Field(
        min_length=1, max_length=CORPUS_BATCH_SIZE,
        description="Folder-relative YAML paths mapped to their UTF-8 source text.",
    )
    reported_commit: str | None = Field(default=None, pattern=r"^[0-9a-fA-F]{40}$")
    snapshot_id: str | None = Field(default=None, min_length=1, max_length=80)


class CorpusSnapshotInfo(BaseModel):
    id: str
    name: str
    repository: str
    commit: str
    subtree: str
    git_tree: str
    file_count: int
    manifest_sha256: SHA256


class CorpusVerificationInput(BaseModel):
    model_config = ConfigDict(extra="forbid")
    files: dict[Annotated[str, Field(min_length=1, max_length=1024)], SHA256] = Field(max_length=3000)


class CorpusHashMismatch(BaseModel):
    path: str
    expected_sha256: SHA256
    actual_sha256: SHA256


class CorpusVerification(BaseModel):
    snapshot: CorpusSnapshotInfo
    verified: bool
    matching_files: int
    missing: list[str]
    unexpected: list[str]
    changed: list[CorpusHashMismatch]


class CorpusMetadata(BaseModel):
    sigma_id: str | None = None
    rule_status: str | None = None
    logsource: dict[str, str] = Field(default_factory=dict)
    tags: list[str] = Field(default_factory=list)


class CorpusOutcome(BaseModel):
    path: str
    status: Outcome
    title: str | None = None
    diagnostics: list[Diagnostic] = Field(default_factory=list)
    metadata: CorpusMetadata | None = None
    sha256: str | None = None
    verified_manifest_sha256: SHA256 | None = None
    rule_id: str | None = None
    revision_id: str | None = None
    disposition: Literal["imported", "existing", "restored", "skipped"] = "skipped"


class CorpusReport(BaseModel):
    profile_version: str = PROFILE_VERSION
    reported_commit: str | None
    snapshot: CorpusSnapshotInfo | None = None
    items: list[CorpusOutcome]


class CorpusSource(BaseModel):
    path: str
    reported_commit: str | None
    recorded_at: str
    metadata: CorpusMetadata
    verified_manifest_sha256: SHA256 | None = None
    verified_at: str | None = None


class MatcherLoadState(StrEnum):
    LOADED = "loaded"
    SKIPPED = "skipped"
    ERROR = "error"


class MatcherProfile(BaseModel):
    version: str
    fingerprint: SHA256
    binary_sha256: SHA256
    mapping_sha256: SHA256
    fixture_sha256: SHA256


class MatcherAdaptation(BaseModel):
    version: str
    input_sha256: SHA256
    original_rejection: str


class MatcherAvailability(BaseModel):
    profile: MatcherProfile
    available: bool
    reason: str | None = None


class MatcherLoadInput(BaseModel):
    model_config = ConfigDict(extra="forbid")
    revision_ids: list[UUID] = Field(min_length=1, max_length=CORPUS_BATCH_SIZE)

    @field_validator("revision_ids")
    @classmethod
    def unique_revisions(cls, ids: list[UUID]) -> list[UUID]:
        if len(ids) != len(set(ids)):
            raise ValueError("Provide each revision UUID at most once.")
        return ids


class MatcherAssessment(BaseModel):
    revision_id: str
    source_sha256: SHA256
    profile: MatcherProfile
    checked_at: str
    state: MatcherLoadState
    code: str
    message: str
    loaded_rules: int | None = None
    probe_matches: int | None = None
    adaptation: MatcherAdaptation | None = None


class MatcherLoadReport(BaseModel):
    profile: MatcherProfile
    items: list[MatcherAssessment]


class MatcherSummary(BaseModel):
    loaded: int
    adapted: int
    skipped: int
    error: int
    unchecked: int


class RevisionMatcherStatus(BaseModel):
    matcher: MatcherAvailability
    assessment: MatcherAssessment | None


class CorpusSourcePage(BaseModel):
    items: list[CorpusSource]
    total: int


class Counts(BaseModel):
    total: int
    eligible: int
    excluded: int
    invalid: int


class RuleActivityDay(BaseModel):
    date: date
    count: int
    eligible: int = 0
    needs_attention: int = 0
    high_severity: int = 0


class RuleFacets(BaseModel):
    platforms: list[str]
    sigma_statuses: list[str]
    attack_tags: list[str]


class RulePage(BaseModel):
    items: list[RuleSummary]
    counts: Counts
    matches: int
    activity: list[RuleActivityDay]
    severities: dict[RuleLevel, int]
    facets: RuleFacets
