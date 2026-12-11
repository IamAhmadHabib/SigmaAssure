---
status: in-progress
last-updated: 2026-12-11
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

## Implemented schema version 1

The [initial migration](../../backend/migrations/001_initial.sql) creates a single rules table of immutable import snapshots. It stores internal UUID, filename, source YAML, source SHA-256, UTC import time, title, outcome and validation JSON. The filename/hash unique key makes subset retries idempotent. The source and validation insert is transactional. Changing a source creates another snapshot. Mutable rule lifecycle and lineage use future migrations.
