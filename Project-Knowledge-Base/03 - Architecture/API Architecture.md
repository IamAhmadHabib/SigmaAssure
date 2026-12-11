---
status: in-progress
last-updated: 2026-12-11
tags:
  - sigmaassure
  - architecture
  - api
---

# API Architecture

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
| GET /api/health | Loopback health query | Service state and profile identifier |
| POST /api/rules/validate | JSON filename and yaml | Per-stage validation and diagnostics. No persistence. |
| POST /api/rules | Same JSON input | 201 for a new import. 200 for an exact original filename/content retry, even after editing the rule. |
| POST /api/rules/create | JSON filename and yaml, with optional request_id UUID | 201 for a new authored rule. An exact request retry returns 200. A reused key with different content returns 409. |
| GET /api/rules | Optional q, status, limit and offset | Latest-revision summaries, matches under the query, global outcome counts and 14 UTC date buckets of new rules |
| GET /api/rules/{rule_id} | Internal UUID | Latest revision and raw YAML, or 404 |
| GET /api/rules/{rule_id}/revisions | Optional limit and offset | Saved revision metadata, newest first, and total count |
| GET /api/rules/{rule_id}/revisions/{number} | One-based saved revision number | Immutable source and validation snapshot, or 404 |
| POST /api/rules/{rule_id}/revisions | JSON filename, yaml and base_revision_id | 201 for an appended revision, 200 for unchanged content or an exact retry, 409 for a stale base |
| GET /api/replay/demo | Loopback request | Fixed synthetic case set with fingerprint and both bundled YAML snapshots |
| POST /api/replay/demo/{number} | Bundled revision 1 or 2 | Fixture run with source, case-set and evaluator identifiers. A missing revision returns 404. |
| POST /api/rules/{rule_id}/revisions/{number}/replay | Existing saved revision number | Evaluates that immutable source on the same fixed case set. A missing revision returns 404. |

Rule writes reject non-JSON bodies, invalid filenames and oversize inputs. A well-formed request can return an invalid or excluded rule result. The library preserves those diagnostics. The validation preview leaves the library unchanged. Read the server [entry point](../../backend/main.py) and [integration tests](../../backend/tests/test_rule_import.py).

Studio authoring returns 422 with structured validation when the YAML or Sigma check fails. Sigma-valid rules outside the supported profile remain marked Outside profile. Imports retain their original filename/hash identity. The library reads the latest revision after a repeated import, and the original file remains available in revision 1. New saves and no-ops return the rule UUID, origin, revision UUID, revision number and saved timestamp.

The library activity buckets use rule creation time and include zero days independently of searches, pagination and edits. Fixture replay returns a verdict, an observed result or explicit inconclusive reason for each case, and the named field checks performed. Results are read-only and returned with input hashes. See [[Rule Engineering Studio]] for the fixture and full matcher workflows.
