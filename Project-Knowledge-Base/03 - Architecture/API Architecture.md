---
status: in-progress
last-updated: 2026-12-11
tags:
  - sigmaassure
  - architecture
  - api
---

# API Architecture

These route names and fields are proposed implementation contracts. Update this note when contracts are implemented and link API tests.

| Method and route                    | Request                                                                | Result                                                                                     |
| ----------------------------------- | ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| POST /rules                         | Local YAML or blank editor creation metadata                           | Local rule ID and revision ID, diagnostics                                                 |
| POST /rules/{id}/revisions          | YAML and base revision identifier                                      | Immutable new revision, conflict if base is stale                                          |
| GET /rules/{id}/revisions           | Pagination cursor                                                      | Revision metadata, hashes and workflow states                                              |
| GET /rule-revisions/{id}/validation | Revision ID                                                            | Syntax, supported-profile, mapping and tag diagnostics with condition view where available |
| POST /rules/draft                   | Analyst intent, selected event IDs, optional example references        | Structured draft or a field-specific missing-evidence/inference error                      |
| POST /replays                       | Rule revision/library snapshot, case set, matcher and mapping snapshot | Job/record ID and recorded inputs                                                          |
| POST /comparisons                   | Kind and compatible snapshot or paired capture identifiers             | Comparison ID or comparability diagnostics                                                 |
| GET /comparisons/{id}               | Comparison ID                                                          | Recorded denominators, per-case deltas and evidence references                             |
| GET /artifacts/{id}                 | Local artifact ID                                                      | Artifact metadata or allowed local content                                                 |

Return typed invalid-input errors, explicit conflict handling for stale revisions, and job statuses for bounded work. Represent skipped, error and unresolved as explicit outcomes. Keep artifact access by ID through allowlisted storage and keep the live guest interface independent of model drafting. Existing experiment API routes remain subject to implementation. See [[Backend Architecture]], [[Database Design]] and [[Access Control]].

## Implemented import API

| Method and route | Request | Response |
| --- | --- | --- |
| GET /api/health | Loopback health query | Service state and profile identifier |
| POST /api/rules/validate | JSON filename and yaml | Per-stage validation and diagnostics. No persistence. |
| POST /api/rules | Same JSON input | 201 for a new snapshot. 200 for an exact filename/content retry. Each response includes the rule and created flag. |
| GET /api/rules | Optional q, status, limit and offset | Page of summaries, matches under the query and global outcome counts |
| GET /api/rules/{rule_id} | Internal UUID | Saved snapshot and raw YAML, or 404 |

The API rejects non-JSON bodies, invalid filenames and oversize inputs. A well-formed request can return an invalid or excluded rule result. The library preserves those diagnostics. No replay outcome is recorded by this endpoint. Read the server [entry point](../../backend/main.py) and [integration tests](../../backend/tests/test_rule_import.py).
