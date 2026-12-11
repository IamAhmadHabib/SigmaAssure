---
status: planned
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

[API integration tests](../../backend/tests/test_rule_import.py) exercise the import parts of VT-22 and VT-23. Verified cases include non-persistent preview, exact-content retries, changed snapshots, persistent source, malformed YAML, unresolved selector names, explicit exclusions, invalid filenames and upload limits. VT-22 still requires the full editing and version workflow. VT-23 still requires ATT&CK and visual condition tests.
