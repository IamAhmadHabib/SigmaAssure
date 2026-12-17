---
status: current
last-updated: 2026-12-17
tags:
  - sigmaassure
  - requirements
  - traceability
---

# Functional Requirements

The formal baseline is SRS §4.1–4.12 with 60 functional requirements. The approved team extension is in §4.13 and has seven stable identifiers. Stated requirements describe intended behavior. See [[Current Project State]] for implementation status and [[Test Cases]] for evidence.

| ID | Requirement | Modules | Use case | Test |
| --- | --- | --- | --- | --- |
| FR-EX.01 | Author and version rules. Create, import, edit and duplicate local Sigma rules in a syntax-highlighted YAML editor. Preserve imported source provenance, store immutable revisions and show a side-by-side YAML diff. A duplicate receives a distinct identity and links its source when identified. | M01, M10–M11 | UC-14 | VT-22 |
| FR-EX.02 | Validate rule structure and metadata. Report YAML and Sigma specification errors, supported-profile eligibility, field mapping diagnostics and metadata checks independently. Render supported selectors and Boolean conditions as a read-only view. Support optional ATT&CK technique tagging against a pinned catalog. Review semantic relevance manually. | M01, M02, M11 | UC-14 | VT-23 |
| FR-EX.03 | Run and review rule tests. Create, label and manage saved positive and negative cases with fixed expected outcomes. Run them against a selected revision using pinned Chainsaw inputs and show each result and evidence reference. A test-backed Validated badge requires a loaded rule, completed matching and a passing positive and negative case set with no unresolved required cases. Persist Draft, Reviewed and Archived as local workflow states. | M09–M11 | UC-14 | VT-24 |
| FR-EX.04 | Draft rules using a local model. Provide a draft action that supplies the analyst brief, selected normalized event fields, supported field and modifier definitions, and two or three reviewed examples to a local Ollama adapter. Validate a bounded structured JSON response and render editable Sigma YAML. Report missing evidence or unavailable inference. Preserve manual authoring and normal validation for generated drafts. | M01, M10–M11 | UC-14 | VT-25 |
| FR-EX.05 | Compare rule library coverage. Evaluate current and proposed library snapshots against the same independently labeled recordings with identical matcher, mapping and configuration. Report newly covered and lost cases, existing overlap, changes in unintended alerts, rule IDs and event links. Report unresolved comparisons and their counts. | M01, M09–M12 | UC-15 | VT-26 |
| FR-EX.06 | Compare field mappings. Replay identical saved EVTX against two pinned Chainsaw mappings while holding rules and matcher fixed. Show source field availability, mapping changes, affected rules, verified detection changes and unresolved rules. Record all input versions and evidence. | M04, M09–M12 | UC-16 | VT-27 |
| FR-EX.07 | Compare telemetry configurations. Compare two pinned Sysmon configurations using attributable recordings from repeated approved benign reference activity under the same guest build, rule library and matcher configuration. Show observed raw field differences and tested detection changes. Mark missing run evidence or uncontrolled configuration differences inconclusive. | M04, M09–M12 | UC-16 | VT-28 |

## Shared rules of interpretation

- BR-18 links review and test evidence to the exact rule revision. An edit receives a fresh revision and test status.
- BR-19 treats model output and imported values as data. The application validates and the analyst reviews the resulting rule.
- BR-20 requires the same recordings and evaluation settings for a library comparison.
- BR-21 requires one intended input change for telemetry comparisons. Raw availability, mapping availability and measured detections are independent observations.
- A passing Studio replay does not populate the live benchmark. A skipped rule or missing evidence produces an inconclusive outcome where that input is required. For an existing comparison-set hit, record the rule and event. Negative library conclusions require enough loaded rule coverage to establish absence.

Read [[Module Overview]], [[Use Cases]], [[Non-Functional Requirements]] and [[Rule Engineering Studio]] before changing these contracts.

## First implementation slice

FR-EX.01 and FR-EX.02 are in progress. Single-file upload and pasted YAML use immutable SQLite import records. The library and API preserve filename, UTF-8 source, SHA-256, timestamp and diagnostics. The rule check pipeline reports YAML, pySigma and initial Windows profile results independently. Validation-only requests leave the library unchanged. The initial profile accepts named-field selectors with string values, one condition string and one of contains, startswith or endswith per field. The Studio creates local rules, validates drafts before saving, records immutable linear revisions, and compares saved YAML side by side. The editor requires YAML and Sigma checks to pass and displays the profile verdict independently. See [[API Architecture]], [[Test Cases]] and [[Rule Engineering Studio]].

FR-EX.02 now includes declared-field coverage against the pinned Sysmon Process Create schema and offline Enterprise ATT&CK technique-tag checks on exact draft or revision source. The reports advise the reviewer independently of profile eligibility and save validation. Checking fields against a guest capture and assessing technique relevance remain evidence and review tasks. See [[Test Cases]].

The Studio also implements source duplication with parent revision provenance for FR-EX.01 and a read-only Boolean and selector view for the supported profile for FR-EX.02. The synthetic demo for FR-EX.03 was removed from the product under ADR-011. The approved requirement and historical evidence remain available for Scope and SRS reconciliation. See [[Rule Engineering Studio]] and [[Test Cases]].

[[Offline Detection Runs]] implements FR-09.1 and FR-09.5 for the local JSON contract. Exact target load checks and complete file scanning contribute to FR-09.2 and FR-09.3. Captured-event attribution and FR-09.4 collateral analysis are pending. Typed run and event references, transactional artifacts, baseline/candidate lineage, evidence endpoints and recovery contribute to FR-10.1–FR-10.5. The controlled experiment, findings and approved-manifest work remain open. The evidence view contributes to FR-11.1, FR-11.3 and FR-11.4. See [[Feature Map and Manual Test Guide]] for the coverage audit.

## M01 folder intake

FR-01.1 compares the pinned SigmaHQ process-creation folder against the complete manifest and verifies saved bytes against the pinned Git commit. Other folders retain reported provenance. FR-01.2 and FR-01.3 apply the shared pySigma and static eligibility pipeline to each file. FR-01.4 provides Library lookup, original revision links and independent Chainsaw load assessments for exact saved revisions. FR-01.5 exports verification discrepancies, static classifications, dynamic counts, per-file outcomes and diagnostic reasons as JSON. See ADR-016 and ADR-022 in [[Architecture Decision Records]], the [[Feature Map and Manual Test Guide]] and [[Test Cases]].

The active M01 profile is `windows-process-creation-v4`. It adds the exact `base64offset|contains` and `fieldref` chains to the v3 profile, which already supports `contains|windash`, `re`, `re|i`, `contains|all` and unmodified scalar `null`. The Library uses the active profile, and history preserves the result recorded at save. Chainsaw compatibility is measured separately with a pinned Sysmon JSON probe. Formal interpretation and captured-event replay are tracked under M02 and M09. See ADR-017, ADR-019, ADR-020 and ADR-022 in [[Architecture Decision Records]] and [[Test Cases]].

ADR-030 extends evidence for FR-01.4 and FR-01.5 and offline matching under FR-09.1–FR-09.3. Record any compatible temporary input separately from its source revision and keep `fieldref` skips explicit. See [[Offline Detection Runs]] and [[Test Cases]].

## Workspace presentation

FR-11.1 and FR-11.4 include the source-backed Overview and saved-revision facets in Library. FR-EX.01 includes the annotated source diff and collapsed unchanged context. FR-EX.02 displays independent checks and declared field mapping in Validation, with an interactive named-selector tree in Conditions. These views extend the runnable workspace coverage. Track the experiment and report requirements separately in [[Feature Map and Manual Test Guide]]. See [[Frontend Architecture]] and [[Test Cases]].

## M02 offline relationships

FR-02.1 translates the pySigma-expanded Boolean condition and supported field predicates into typed nodes. FR-02.2 encodes case-insensitive strings, wildcard and list semantics, presence, and same-event field references in Z3 under a published process-creation domain. FR-02.3 checks both rules for satisfiability before testing the shared and exclusive regions. FR-02.4 records region outcomes and abstract models or the explicit unsupported, unknown or timeout reason. FR-02.5 uses independent finite-domain evaluation and witness checks. The 36 semantic fixtures met the module acceptance criterion. See ADR-023, [[Test Cases]] and [[API Architecture]].

ADR-029 broadens implementation support for FR-02.1, FR-02.2 and FR-02.5 with a bounded regex subset and RE2 witness checks. The approved requirement text remains in the SRS. See [[Backend Architecture]] and [[Test Cases]].

For FR-02.4 and FR-02.5, Rule Studio explains the shared and exclusive regions and displays the same verified hypothetical event with the left and right outcomes side by side. The evidence still records individual rule satisfiability checks. See [[Frontend Architecture]] and [[Test Cases]].

## M03 integration and M04 handoff

FR-03.1, FR-03.4 and FR-03.5 have owner-reported pilot evidence. FR-03.2 and FR-03.3 remain partial pending approved M05 support and safe cancellation on the guest. The fixed marker and evidence handoff are documented in [[Windows Lab Controller]]. FR-04.4 has initial export health checks and FR-04.5 stores immutable original EVTX. Parsed event references, missing-root checks and attribution are pending. M10 and M11 expose this evidence through [[API Architecture]] and [[Frontend Architecture]]. This implementation record leaves the formal requirements unchanged.
