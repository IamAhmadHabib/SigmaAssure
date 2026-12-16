---
status: in-progress
last-updated: 2026-12-17
tags:
  - sigmaassure
  - architecture
  - database
---

# Database Design

SQLite stores structured evidence and artifact pointers. Binary EVTX stays in an artifact directory with recorded SHA-256. Extend the SRS Appendix A ER model with these proposed entities.

| Entity | Key relationships and fields |
| --- | --- |
| Rule / RuleRevision | Rule identity, origin and upstream source UUID/commit where relevant. Immutable revision number, YAML bytes or artifact pointer, SHA-256, parent revision, author and created time. Keep local workflow status scoped to revision or recorded transition. |
| TestCaseSet / TestCase | Versioned set membership and expected hit or quiet, with run/event artifact IDs, scenario description and label provenance. Freeze expected outcomes before replay. |
| RuleSetSnapshot / SnapshotMember | Immutable ordered membership of local revisions and/or pinned upstream snapshots. Store fingerprint and source. |
| EnvironmentSnapshot | Guest build, Sysmon configuration hash, matcher binary/version and mapping hash. |
| ReplayRun / CaseResult | Immutable input fingerprint, completion status and a per-case outcome. Associate loaded/skipped outcomes, match rule IDs and event references. |
| Comparison / ComparisonResult | Kind, left/right replay IDs, comparability verdict, case differences and data availability. For Sysmon pairs store preparation, run and attribution identifiers. |
| DraftGeneration | Model tag/digest, prompt-template version, example IDs and selected field/evidence references. Link to an accepted editor draft when saved. |
| Artifact | Hash, relative storage key, type, source and integrity/availability status. |

Enable foreign keys and unique lineage constraints in the actual migration. Make revision creation and evidence references transactional. Use content hashes to detect changed artifacts and preserve partial runs on interruptions. Apply shared snapshot fingerprints to comparison checks. Exact table names, deduplication and migration library are open. See [[Backend Architecture]], [[Testing Strategy]] and [[Decision Index]].

## Schema version 1 baseline

The [initial migration](../../Code/backend/migrations/001_initial.sql) creates a single rules table of immutable import snapshots. It stores internal UUID, filename, source YAML, source SHA-256, UTC import time, title, outcome and validation JSON. The filename/hash unique key makes subset retries idempotent. The source and validation insert is transactional. Importing different source bytes creates another snapshot. Schema version 2 migrates each snapshot into a rule with an initial revision.

## Implemented schema version 2

The [revision migration](../../Code/backend/migrations/002_rule_revisions.sql) preserves existing local rule UUIDs, original rule text and validations as revision 1. The rules table stores stable identity, first save time and the optional unique original import filename/hash. The revision table stores per-version filename, source, hash, status and validation JSON with a foreign key and unique sequential number under each rule. A rule's latest version is its highest revision number. The original import key keeps file retries idempotent even after later edits.

The [store](../../Code/backend/store.py) acquires a write lock before reading the schema version or checking an edit's base. Unchanged saves and exact retries reuse recorded revisions. A stale edit with different content returns 409. The workspace database is migrated at application startup.

## Implemented schema version 3

[Migration 003](../../Code/backend/migrations/003_rule_organization.sql) adds a Boolean star and an optional foreign key to the source revision on the stable rule record. Existing rules start unstarred with an empty derivation. Starring a rule does not append a revision. A duplicate links its exact source revision when saving the new rule, so later source edits leave provenance intact. Saved views are browser preferences. See [[API Architecture]] and [[Rule Engineering Studio]].

## Implemented schema version 4

[Migration 004](../../Code/backend/migrations/004_rule_deletion.sql) adds a nullable UTC deletion timestamp to the rule record. Existing rules start active. A confirmed deletion verifies the current revision UUIDs of the entire selection and sets the timestamps and clears stars in one transaction. Lists and activity omit deleted rules. Saved YAML, hashes and derivations remain available through read-only links. An exact reimport clears the timestamp and reuses the same rule and revisions. See ADR-015 in [[Architecture Decision Records]].

## Implemented schema version 5

[Migration 005](../../Code/backend/migrations/005_corpus_sources.sql) adds `corpus_sources` keyed by the original revision UUID, the folder-relative path and the reported commit. An omitted commit uses an empty key in SQLite and returns null from the API. The row keeps the first observed UTC timestamp and extracted metadata. The original revision supplies the exact UTF-8 YAML, SHA-256 and saved validation. Different paths or reported commits can point to the same revision. Retrying the same source adds no duplicate rule, revision or provenance row. Each batch saves accepted sources transactionally and uses the Library's existing restoration behavior. See ADR-016 in [[Architecture Decision Records]] and [[API Architecture]].

## Implemented schema version 6

[Migration 006](../../Code/backend/migrations/006_rule_profile_validations.sql) adds `rule_profile_validations` by revision UUID and profile version. On startup the store checks already saved source against the active profile when its assessment is missing. The transaction preserves every rule and revision record and adds versioned assessment rows. Subsequent startups reuse those rows. Library filtering and counts use the active assessment. Revision History and Compare retain the validation at save. Allow startup to complete before opening a migrated preview with a large library. See ADR-017 in [[Architecture Decision Records]] and [[API Architecture]].

Profile v4 keeps the schema 6 assessment design. Older assessments remain under their own profile keys and the active lookup uses v4 after reassessment. See ADR-020 in [[Architecture Decision Records]].

Full-library deletion uses the existing rule-level timestamps and retains source, assessments and provenance. The atomic fingerprint check covers active rule membership and each latest revision UUID. See ADR-018 in [[Architecture Decision Records]].

## Implemented schema version 7

[Migration 007](../../Code/backend/migrations/007_rule_display_metadata.sql) adds one derived display record per revision UUID. It stores normalized platform, Sigma status and declared ATT&CK tags for Library facets and Studio properties. Startup backfills legacy revisions from recorded corpus metadata where available and otherwise uses bounded parsing of the exact saved YAML. New revision writes save their display metadata in the same transaction. The migration preserves the original rule and revision records, source hashes, provenance and versioned validation assessments. See ADR-021 in [[Architecture Decision Records]] and [[API Architecture]].

## Implemented schema version 8

[Migration 008](../../Code/backend/migrations/008_corpus_evidence.sql) adds `verified_corpus_sources` and `matcher_assessments`. Verified sources reference the existing provenance key and store the trusted manifest SHA-256 and verification time. A reported commit can receive proof later after a successful pinned import of the exact bytes. Add this proof inside the import transaction and preserve the original observation.

Matcher assessments are keyed by revision UUID and probe fingerprint. Store the source hash, pinned inputs, UTC check time, outcome and applicable diagnostics. Save results after checking without holding a write lock while a matcher process runs. Retain terminal results and allow transient errors to be retried. The additional tables keep the original source, metadata and validation records available across the migration. See [[API Architecture]] and ADR-022 in [[Architecture Decision Records]].

The v3 probe fingerprint includes the modifier compatibility version. Adapted results record the temporary rule input hash alongside the saved source hash in the existing evidence JSON. Prior assessments retain their original fingerprint. See ADR-030 in [[Architecture Decision Records]].

## Implemented schema version 9

[Migration 009](../../Code/backend/migrations/009_formal_comparisons.sql) adds append-only formal comparisons by UUID. Each comparison references both exact saved revisions. Its evidence contains source hashes, profile and solver version, the query budget, outcomes and confirmed witnesses. The engine solves before writing the record, leaving stored evidence tied to the source revisions if either rule later receives an edit or is soft deleted. See [[API Architecture]] and ADR-023 in [[Architecture Decision Records]].

## Implemented schema 10 · Offline detection evidence

[Migration 010](../../Code/backend/migrations/010_detection_runs.sql) adds `detection_inputs`, `detection_runs` and `detection_run_revisions`. An input hash deduplicates exact byte copies. The run UUID stores the filename, contract, input FK, pinned matcher identity and lease. Baseline and candidate rows are linked to existing saved revisions and capture the source details used at submission. Verified matches and structured failure evidence are stored in typed JSON fields on the revision rows.

The first transaction registers the immutable inputs and a 60-second worker lease. The final transaction updates the revision results together with the run status. Startup and subsequent reads recover expired attempts as interrupted. A stale worker cannot finalize an interrupted attempt. Compare results from the stored match sets. See [[Offline Detection Runs]] and ADR-024 in [[Architecture Decision Records]].

## Implemented schema 11 · M03 evidence

[Migration 011](../../Code/backend/migrations/011_lab_runs.sql) adds `lab_runs` with a unique controller ID, UTC import time, typed summary JSON, original report bytes and an optional original EVTX. The host calculates both SHA-256 values. [LabStore](../../Code/backend/lab_runs.py) serializes inserts with an immediate transaction. Matching retries reuse the row. A conflicting ID preserves the first import. A report-only import also freezes that ID. Downloads verify the bytes again. History selects only summaries. The existing JSON detection tables retain their own format. See [[Windows Lab Controller]] and [[Test Cases]].
