---
status: in-progress
last-updated: 2026-12-17
tags:
  - sigmaassure
  - architecture
  - api
---

# API Architecture

## Implemented offline detection endpoints

| Endpoint | Input | Result |
| --- | --- | --- |
| POST /api/detection-runs | JSON `request_id`, `baseline_revision_id`, optional `candidate_revision_id`, `filename` and `events_base64` | 201 with the recorded attempt. The same ID and inputs return 200. Unknown revisions return 404, changed inputs for an existing ID return 409, invalid input returns 422 and an oversized request returns 413. |
| GET /api/detection-runs | Optional `limit` 1–30 and nonnegative `offset` | Recent run summaries and total. |
| GET /api/detection-runs/sample-events | None | Raw bytes of the bundled public synthetic Sysmon JSON fixture. |
| GET /api/detection-runs/{id} | Run UUID | Input and revision refs, execution state and result evidence. |
| GET /api/detection-runs/{id}/export | Run UUID | JSON evidence attachment. |
| GET /api/detection-runs/{id}/input | Run UUID | Original event JSON bytes as an attachment after SHA-256 verification. |

A creation request accepts one or two different saved revisions of the same rule. The API reserves the UUID and records the input before starting the bounded matcher. A retry can observe `running`, `finished` or `interrupted`. A finished run may contain completed, skipped or failed revisions. The response's `difference` is present only when both revisions completed. Endpoints set `Cache-Control: no-store`. See [[Offline Detection Runs]], [[Backend Architecture]] and [[Database Design]].

The planned contracts below cover upcoming Studio and experiment work. Implemented library routes appear further down.

| Method and route                    | Request                                                                | Result                                                                                     |
| ----------------------------------- | ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| GET /rule-revisions/{id}/validation | Revision ID                                                            | Syntax, supported-profile, mapping and tag diagnostics with condition view where available |
| POST /rules/draft                   | Analyst intent, selected event IDs, optional example references        | Structured draft or a field-specific missing-evidence/inference error                      |
| POST /replays                       | Rule revision/library snapshot, case set, matcher and mapping snapshot | Job/record ID and recorded inputs                                                          |
| POST /comparisons                   | Kind and compatible snapshot or paired capture identifiers             | Comparison ID or comparability diagnostics                                                 |
| GET /comparisons/{id}               | Comparison ID                                                          | Recorded denominators, per-case deltas and evidence references                             |
| GET /artifacts/{id}                 | Local artifact ID                                                      | Artifact metadata or allowed local content                                                 |

Return typed invalid-input errors, explicit conflict handling for stale revisions, and job statuses for bounded work. Represent skipped, error and unresolved as explicit outcomes. Keep artifact access by ID through allowlisted storage and keep the live guest interface independent of model drafting. Existing experiment API routes remain subject to implementation. See [[Backend Architecture]], [[Database Design]] and [[Access Control]].

## Implemented rule library and Studio API

| Method and route | Request | Response |
| --- | --- | --- |
| GET /api/health | Loopback health query | Service state and profile identifier, with no-store caching policy |
| POST /api/rules/validate | JSON filename and yaml | Per-stage validation and diagnostics, with advisory `review.mapping` and `review.attack`. No persistence. |
| POST /api/rules | Same JSON input | 201 for a new import. 200 for an exact original filename/content retry, even after editing. A deleted import reuses its identity and returns `restored: true` on restoration. |
| POST /api/rules/import-folder | JSON `files` maps 1–24 folder-relative YAML paths to UTF-8 text. Optional `reported_commit` is 40 hexadecimal characters. With `snapshot_id`, paths are relative to the pinned subtree. | 200 with static outcomes, per-file diagnostics and verified manifest hash when applicable. Unknown snapshot returns 404 and a conflicting commit returns 409. |
| GET /api/rules/corpus-snapshots | None | Trusted snapshot descriptor with commit, subtree, Git tree, file count and manifest SHA-256. |
| POST /api/rules/corpus-snapshots/{snapshot_id}/verify | JSON `files` maps selected subtree-relative paths to SHA-256 hashes. | Read-only comparison with the trusted manifest, including matching count and missing, unexpected and changed paths. |
| GET /api/rules/matcher | None | Pinned matcher profile, binary, mapping and fixture SHA-256 values, and availability. |
| GET /api/rules/matcher-summary | None | Uncached counts of loaded, adapted, skipped, errored and unchecked latest active revisions under the pinned matcher fingerprint. Adapted is a subset of loaded. |
| POST /api/rules/matcher-load | JSON `revision_ids` contains 1–24 distinct saved revision UUIDs. | Ordered load assessments with state, reason and versioned evidence. Returns 404 for unknown revisions and 503 when the pinned binary is unavailable. |
| GET /api/rules/formal-profile | None | Current `process-creation-strings-v2` domain, case and presence semantics, and pinned Z3 version. Previously recorded comparisons retain their original profile. |
| POST /api/rules/formal-comparisons | JSON `left_revision_id`, `right_revision_id` and optional `budget_ms` and `budget_scope`. The default `total` scope accepts 1–5,000 ms and defaults to 1,800 ms. The `per_query` scope accepts 1–15,000 ms per solver check. | 201 with a persisted relationship, budget and scope, revision hashes, region statuses, witnesses and uncertainty reasons. For each verified witness, `witness_checks` records the checked rule sides and decisive field conditions. Results without recorded checks return an empty list. Unknown revision returns 404. |
| GET /api/rules/formal-comparisons/{comparison_id} | Comparison UUID | Returns the complete recorded comparison, including source hashes and query results, or 404. |
| POST /api/rules/create | JSON filename and yaml, with optional request_id UUID | 201 for a new authored rule. An exact request retry returns 200. A reused key with different content returns 409. |
| GET /api/rules | Optional `q`, `status`, `level`, `high_severity`, `platform`, `sigma_status`, `attack_tag`, `origin`, `starred`, `needs_attention`, `created_on`, `sort`, `limit`, `offset` and `activity_days` | Active latest-revision page, filtered match count, global validation and severity totals, available facets and UTC creation buckets |
| GET /api/rules/delete-all | Active-library preview | Uncached active count and a SHA-256 fingerprint of the ordered active rule and latest revision IDs. |
| POST /api/rules/delete-all | JSON `fingerprint` from the confirmation preview | 204 for confirmed deletion of the complete active library. 409 if the active set or a latest revision changed. The check and soft deletion share one transaction. |
| GET /api/rules/{rule_id} | Internal UUID | Latest revision, raw YAML and deletion timestamp when present, or 404 |
| POST /api/rules/delete | `base_revisions` object mapping each selected rule UUID to its current revision UUID | 204 for a confirmed selection, including an already-deleted rule. A stale selection returns 409 and an unknown ID returns 404. The entire write is atomic. |
| GET /api/rules/{rule_id}/revisions | Optional limit and offset | Saved revision metadata, newest first, and total count |
| GET /api/rules/{rule_id}/revisions/{number} | One-based saved revision number | Immutable source with current `validation` and the original `saved_validation` when the profile changed, or 404. Revision history summaries keep the outcome at save. |
| GET /api/rules/{rule_id}/revisions/{number}/sources | Saved revision number and optional limit and offset | Folder provenance ordered by recorded time and path. Includes relative path, reported commit, metadata and UTC timestamp. An existing revision without sources returns an empty page. Unknown revisions return 404. |
| POST /api/rules/{rule_id}/revisions | JSON filename, yaml and base_revision_id | 201 for an appended revision, 200 for unchanged content or an exact retry, 409 for a stale base |
| PUT /api/rules/{rule_id}/star | JSON starred Boolean | Idempotently sets the rule star, or returns 404 |
| GET /api/rules/{rule_id}/revisions/{number}/logic | Saved revision number | Condition expression and typed tree with selectors for supported sources, or an unavailable reason |
| GET /api/rules/{rule_id}/revisions/{number}/review | Saved revision number | Field mapping and ATT&CK review from that revision's YAML. Unknown revisions return 404. |
| GET /api/rules/{rule_id}/revisions/{number}/matcher-load | Saved revision number | Pinned matcher capability and stored load assessment for the exact revision, or null assessment when unchecked. |
| POST /api/rules/{rule_id}/revisions/{number}/duplicate | JSON request_id UUID | Creates an authored copy of the exact revision, or returns 200 for an exact retry. A reused key with different inputs returns 409. |

Rule writes reject non-JSON bodies, invalid filenames and oversize inputs. A well-formed request can return an invalid or excluded rule result. The library preserves those diagnostics. The validation preview leaves the library unchanged. Read the server [entry point](../../Code/backend/main.py) and [integration tests](../../Code/backend/tests/test_rule_import.py).

The folder endpoint bounds the JSON envelope and enforces the 64 KiB per-file limit. Paths are metadata. A bad path or pinned hash mismatch returns `invalid` and `skipped`. Readable invalid YAML retains its source and diagnostics. The other dispositions are `imported`, `existing` and `restored`. The browser checks the full manifest before starting pinned import. The server recomputes each uploaded file's SHA-256 before recording verification. Proof and rule registration share the batch transaction. See [[Database Design]] and the [corpus evidence tests](../../Code/backend/tests/test_corpus_evidence.py).

Matcher checks read exact saved YAML and record `loaded`, `skipped` or `error` under a fingerprint of the pinned binary, mapping, synthetic fixture and compatibility version. A successful load with zero fixture hits remains `loaded`. After a supported modifier rejection, the runner can retry with one equivalent temporary rule. Probe and detection results include `adaptation` when that input is used, with its hash, conversion version and original lint reason. The saved revision hash still identifies the original bytes. Terminal assessments are reused and execution errors may be retried. See [[Test Cases]], ADR-022 and ADR-030 in [[Architecture Decision Records]].

Formal comparisons measure match-set relationships in a fixed abstract domain. `left_contains_right` means every right match is a left match and the left predicate has at least one exclusive match. A completed comparison can also report equivalence, the reverse containment, overlap, disjointness, an empty-rule state, unsupported input or an unresolved result. Each query reports `sat`, `unsat`, `unknown` or `timeout` independently. Only SAT models confirmed by the independent evaluator include a witness. See ADR-023 in [[Architecture Decision Records]] and [[Test Cases]].

Health, draft validation and folder results expose the active profile `windows-process-creation-v4`. Library status filters and counts use current assessments. The detail API serves the original recorded validation as `saved_validation` for prior profile versions. The Conditions API preserves selector keys and source values, including Base64 substring selectors, field references and unmodified YAML `null` as JSON null. See [[Database Design]] and ADR-020 in [[Architecture Decision Records]].

Studio authoring returns 422 with structured validation when the YAML or Sigma check fails. Sigma-valid rules outside the supported profile remain marked Outside profile. Imports retain their original filename/hash identity. The library reads the latest revision after a repeated import, and the original file remains available in revision 1. New saves and no-ops return the rule UUID, origin, revision UUID, revision number and saved timestamp.

Search matches title, filename and Sigma ID. Filters and stable sort are applied before paging. `high_severity=true` selects high and critical severity. Platform, Sigma status and ATT&CK tag filters match normalized values from the latest revision, including the `attack.` prefix for tags. Rule summaries and details expose `metadata.platform`, `metadata.sigma_status` and `metadata.attack_tags` for the exact revision returned. `facets` lists values from the active library, and `severities` includes the count for each defined Sigma level.

The global activity series defaults to 14 days. Pass `activity_days` between 1 and 30 to change the window. Each bucket includes `count`, `eligible`, `needs_attention` and `high_severity` for active rules grouped by their original UTC creation date and evaluated at their latest revision. The aggregates and the page use the same read transaction. See [[Frontend Architecture]] and [[Database Design]].

Duplicates record the immutable parent revision with revision 1 of the new rule. The condition route reads the saved source and never alters it. See [[Backend Architecture]] and [[Rule Engineering Studio]].

Deletion filters active library queries and keeps direct detail and revision reads available for provenance. Edits, new duplicates and star changes on a deleted rule return a conflict. Reimporting the exact original restores its entry without creating another revision or restoring its star.

Review results name their mapping and catalog releases. A mapping lists each distinct declared field, its selector names, the Sysmon XML location or the casing hint where available, and keyword selectors without a path. ATT&CK statuses are active, revoked, deprecated, unknown, invalid format and unchecked. An unavailable check includes its reason. The two reports are advisory and calculated from source on request. The saved YAML and its original validation snapshot stay immutable.

## M03 lab files

`POST /api/lab-runs` accepts multipart file parts `report` (`run.json`, 256 KiB) and `evtx` (`sysmon.evtx`, 64 MiB). A completed marker report requires both. An unsuccessful run can be recorded without a capture. The stream limits include 16 KiB for multipart framing. The [entry point](../../Code/backend/main.py) accepts files only. It never uses a path or command from the record. See [[Windows Lab Controller]] for checks.

| Route or outcome | Behavior |
| --- | --- |
| POST responses | 201 for new bytes, 200 for an exact retry, 409 for different bytes under an existing ID. A bad media type returns 415, over-limit requests return 413 and rejected evidence returns 422. |
| `GET /api/lab-runs` | Most recent imports first. `offset` defaults to 0 and `limit` defaults to 12 with a maximum of 30. |
| `GET /api/lab-runs/{run_id}` | Recorded status, environment, guest UTC window, PID, check results, file digests and review issues. Counts are controller-reported. |
| `GET /api/lab-runs/{run_id}/run.json` and `/sysmon.evtx` | Exact attachment after digest verification. Absent files return 404 and altered bytes return 409. |

Review [[Security Architecture]] before handling lab files. [[Offline Detection Runs]] remains independent.
