---
status: current
last-updated: 2026-12-17
tags:
  - sigmaassure
  - decisions
---

# Decision Index

| ID | Decision | Status |
| --- | --- | --- |
| ADR-001 | Keep Studio and the two comparisons in the existing 12 modules | Team-approved |
| ADR-002 | Use optional local few-shot rule drafting and deterministic validation | Team-approved design direction. Model selection pending. |
| ADR-003 | Version rules, inputs and observations independently | Team-approved design direction. Physical schema pending. |
| ADR-004 | Reconcile module ownership to SRS v1.2 for working documents | Working allocation. Confirmation pending. |
| ADR-005 | Use linked project notes and lightweight repository verification | Adopted for this workspace |
| ADR-006 | Start with immutable local imports and staged validation | Implemented |
| ADR-007 | Use the Attio reference with original SigmaAssure tokens | Historical visual baseline. Updated by ADR-010. |
| ADR-008 | Use linear revision history and validate Studio saves | Implemented |
| ADR-009 | Add library charts and a fixed-input instructor replay workflow | Historical. Fixture replay retired by ADR-011. |
| ADR-010 | Use a shared analytical workspace and check the running API before replay | Superseded by ADR-011. |
| ADR-011 | Use a graphite workspace for rule authoring and review | Implemented. ADR-012 updates the palette. |
| ADR-012 | Use neutral active navigation with light and dark slate-blue themes | Implemented. ADR-013 updates the default and palette. |
| ADR-013 | Start in Light and refresh both themes with cobalt | Implemented at the user's request. |
| ADR-014 | Review declared fields and tags against pinned offline references | Implemented for the initial Sysmon mapping and Enterprise ATT&CK. |
| ADR-015 | Delete from the active library and retain revision provenance | Implemented |
| ADR-016 | Validate local SigmaHQ folder batches and attach source provenance to original revisions | Implemented. Checkout verification remains open. |
| ADR-017 | Version static eligibility while preserving validation at save | Implemented for Windows process-creation v2. |
| ADR-018 | Confirm whole-library soft deletion against the active snapshot | Implemented |
| ADR-019 | Admit windash and regex chains under a versioned static profile | Implemented for Windows process-creation v3. |
| ADR-020 | Admit Base64 substring and field-reference selectors under a versioned static profile | Implemented for Windows process-creation v4. |
| ADR-021 | Refresh both workspace themes and derive Library facets from immutable revisions | Implemented and verified in Chrome. |
| ADR-022 | Verify a pinned SigmaHQ snapshot and measure exact-revision Chainsaw loads | Implemented and tested for all five M01 requirements. |
| ADR-023 | Compare saved revisions under a bounded offline string domain | Implemented and tested for all five M02 requirements. |
| ADR-024 | Record exact-revision Chainsaw outcomes on uploaded Sysmon JSON | Implemented and tested as the offline M09 and M10 slice. |
| ADR-025 | Use VMware Workstation guest operations and a clean snapshot | Two owner-reported pilots. See ADR-026 for the subsequent restriction and integration. |
| ADR-026 | Restrict the marker pilot and integrate data-only M03 evidence | Implemented offline. Live requalification and M05 approvals pending. |
| ADR-027 | Separate the application from reports and reference material | Implemented with existing data paths and current SRS checks. |
| ADR-028 | Give Studio solver checks independent time limits | Implemented at the project owner's request. |
| ADR-029 | Support a bounded Sigma regex subset in the formal comparison domain | Implemented. Expands the ADR-023 domain with independent RE2 witness checks. |
| ADR-030 | Retry supported modifier rejections in the pinned Chainsaw runner | Implemented. Versioned compatibility evidence extends ADR-022 and ADR-024. |

[[Architecture Decision Records]] contains context, consequences and revisit triggers. Open selections also appear in [[Pending Tasks]]. Historical context and document changes are recorded in [[Changelog]].
