---
status: in-progress
last-updated: 2026-12-11
tags:
  - sigmaassure
  - testing
  - acceptance
---

# Test Cases

Baseline tests VT-01–VT-21 are listed in SRS Appendix D. The extension fixtures below begin in planned status. Add evidence IDs, run dates, tool versions and actual outcome in the test ledger once executable tests exist.

| ID | Trigger | Expected observable result |
| --- | --- | --- |
| VT-22 | Create, import, duplicate and edit a local rule | Revision history resolves to original bytes and provenance. A duplicate receives a distinct identity. |
| VT-23 | Invalid YAML, unsupported modifier and absent ATT&CK identifier | Each receives a specific diagnostic. A supported condition renders with the parsed precedence. |
| VT-24 | Expected hit, expected quiet case, skipped target and subsequent edit | Show per-case outcomes and evidence. Only a resolved pass validates the tested revision. |
| VT-25 | Valid structured response, unsupported field, service unavailable | Only schema-admitted output becomes an editable draft. Manual authoring remains available. |
| VT-26 | Identical saved events with current and proposed libraries | Report gain, loss, overlap, unwanted alert and unresolved case with explicit counts and records. |
| VT-27 | Saved raw field present under two different mappings | Identify mapping impact separately from raw field presence. Link each verified alert change. |
| VT-28 | Paired benign recordings from two Sysmon configurations | Report observed field differences and resolved rule changes. Mixed inputs or missing attributable events yield an inconclusive comparison. |

Prioritize an end-to-end harmless file or process fixture, negative gates for missing telemetry and skipped rules, and read-only replay before expanding the benchmark. Do not count these proposed examples as results. See [[Testing Strategy]], [[Functional Requirements]] and [[Change Assessment]].

## First rule import checks

[API integration tests](../../backend/tests/test_rule_import.py) exercise the import parts of VT-22 and VT-23. Verified cases include non-persistent preview, exact-content retries, changed snapshots, persistent source, malformed YAML, unresolved selector names, explicit exclusions, invalid filenames and upload limits. This was the import-only baseline for VT-22 and VT-23.

## Studio authoring and upstream import checks

[Revision integration tests](../../backend/tests/test_rule_revisions.py) exercise validated creation, immutable editing, version listing, exact retries, stale and concurrent saves, and migration of an existing import with its original UUID, source bytes and validation. The Chrome smoke tests covered the save gate, invalidation of an earlier preview after editing, source comparison across three revisions, persistence after reload, and a conflicting save that kept the draft and refreshed the inspector. The 390 px view kept horizontal scrolling within the comparison.

The Chrome import run verified these sources. The SigmaHQ commit was `97a340da810a1dc0a0f937caf462c912a9923528`. The upstream files were used as local verification inputs.

| Source | Structural outcome | Project profile verdict |
| --- | --- | --- |
| [Lab Inventory From Downloads](../../fixtures/rules/lab-inventory-downloads.yml) | YAML and Sigma passed | Profile ready |
| [Security Privileges Enumeration Via Whoami.EXE](https://github.com/SigmaHQ/sigma/blob/97a340da810a1dc0a0f937caf462c912a9923528/rules/windows/process_creation/proc_creation_win_whoami_priv_discovery.yml) | YAML and Sigma passed | Profile ready |
| [Whoami.EXE Execution Anomaly](https://github.com/SigmaHQ/sigma/blob/97a340da810a1dc0a0f937caf462c912a9923528/rules/windows/process_creation/proc_creation_win_whoami_parent_anomaly.yml) | YAML and Sigma passed | Outside profile for its null-valued selector |

These checks cover the import, edit, and versioning parts of VT-22 and the YAML/Sigma/profile portions of VT-23. Rule duplication, formal condition view, ATT&CK validation and VT-24 matcher-backed cases remain open.

## Instructor demo verification

**2026-12-11 · VT-24 fixture rehearsal.** [Replay integration tests](../../backend/tests/test_replay_demo.py) ran with evaluator `fixture-replay-v1` on [lab-inventory-v1](../../fixtures/replay/lab-inventory-v1.json), SHA-256 `678fa509964bcb25430fb8b4983572a0aab720558afef739f81c549bfa49ec27`. Revision 1 matched both events and passed one of two cases. Revision 2 matched Downloads and left Program Files quiet, passing two of two. The tests also verified old saved revision identity, explicit missing-revision errors, missing-field and outside-profile inconclusive outcomes, and library activity counting a rule once across revisions. Full VT-24 still requires pinned Chainsaw and recorded artifacts.

The backend suite passed all 20 tests and the frontend production build passed. Chrome verified the empty library, sample validation and import, a chart legend driving the table filter, both replay verdicts, stale results clearing after changing revision, source diff and event inspection, saved Studio reload, and an inconclusive replay. Dated test-library records produced four UTC activity buckets with the expected counts. Both workspaces fit at 320, 390, 768 and 1440 px. The session captured desktop and mobile screenshots as `rule-library.png`, `rule-studio.png`, `rule-library-mobile.png` and `rule-studio-mobile.png` in its local Playwright output.
