---
status: current
last-updated: 2026-12-17
tags:
  - sigmaassure
  - project-memory
  - changelog
---

# Changelog

## 2026-12-17 · Windows test and workspace launchers

Added a double-click menu for the presentation's automated tests. The main launcher now opens the selected workspace in the browser, reuses a running instance, and keeps startup errors visible.

## 2026-12-17 · Compare two rules on one example at a time

Rule Studio displays the shared and exclusive regions, each with the example event and its left and right outcomes. Individual solver checks remain available in the evidence.

## 2026-12-17 · Rule comparison explanations

Rule Studio now labels possible matches **Example found** and explains each region. New evidence retains the rule condition checks used to validate each hypothetical example. See [[Frontend Architecture]] and [[API Architecture]].

## 2026-12-17 · Demo run workflows

Added current Chainsaw counts, per-region Venn colors, benign comparison examples, built-in synthetic detection input and a Windows helper for deriving Process Create JSON. Both run screens now load with the application entry. See [[Frontend Architecture]], [[API Architecture]] and [[Offline Detection Runs]].

## 2026-12-17 · Chainsaw modifier compatibility

Added a bounded retry for selected modifier rejections and recorded temporary input hashes in load and scan evidence. The pinned 1,193-rule probe loaded 1,192 rules, including 87 via compatibility. See ADR-030 and [[Test Cases]].

## 2026-12-17 · Rule comparison Venn diagram

Added a Venn diagram for the shared and exclusive solver results with Light and Dark styling. See [[Frontend Architecture]] and [[Test Cases]].

## 2026-12-17 · Formal regex support

Added `process-creation-strings-v2` with a bounded Sigma regex subset and independent RE2 checks for returned witnesses. See ADR-029.

## 2026-12-17 · GitHub publication policy

The owner approved automatic publication of verified changes and their vault notes to the configured public or private GitHub repository. See [[Development Setup]] and [[Documentation Governance]].

## 2026-12-17 · Default preview recovery

Restarted port 8000 with the current solver API and verified the reported Studio comparison received a recorded result. See [[Test Cases]].

## 2026-12-17 · Independent Studio time limits

Each formal solver check in Studio has a 15-second limit. The evidence records the budget and its scope. See ADR-028 and [[Test Cases]].

## 2026-12-17 · Studio solver budget

**Compare rule logic** requests a 5-second total budget for each selected pair. See [[Frontend Architecture]] and [[Test Cases]].

## 2026-12-17 · SDS evaluation deck revision

Saved a new editable local PowerPoint with 19 slides. Added explicit responses to the SRS concerns, actual outcomes for selected tests and viewer links for dense figures and the recorded demo. Preserved the SDS images, separate logical and physical data slides and the original uncropped Overview. See [[Session Handover]].

## 2026-12-17 · Focused SDS walkthrough

Rebuilt the presentation as 19 PowerPoint slides. Slides 5–13 show ten SDS figures. Only the two use case diagrams share a slide. The deck follows the Eclipse example with SigmaAssure colors. Slide 14 answers the SRS feedback and slide 17 shows the complete dashboard. Added a local viewer for all ten diagrams and four full Chrome captures. See [[Session Handover]] and [[Development Setup]].

## 2026-12-16 · SDS presentation

Prepared 20 slides and presenter notes. Added the [rehearsal launcher](../../Code/Start-SDS-Demo.cmd) and [temporary workspace runner](../../Code/scripts/sds_demo.py) for the three recorded examples. See [[Development Setup]] and [[Session Handover]].

## 2026-12-16 · Application paths

Moved the application, lab controller, fixtures and scripts into `Code/`. Added a Windows launcher and updated workflow paths and document checks. Archived duplicate reports locally and preserved both databases. See [[Knowledge Base Map]] and [[Session Handover]].

## 2026-12-14 · Team report set

Added the owner-requested Scope 1.1, SRS 1.3 and SDS 1.2 Word files to `Reports/` in the private repository. Existing root documents and formal requirements are unchanged. [[Project Scope]] identifies the baseline and [[Session Handover]] records the file checks.

## 2026-12-14 · SDS 1.2

Shortened the report by grouping requirements by module and quality category. Captions identify the shared business rules and the tables retain individual IDs. The sequence diagrams share pages in pairs and remain in §3.5.3. The abbreviations and table index each occupy one page. [[Session Handover]] records the current local files. Application behavior, approved requirements and recorded test results remain unchanged.

## 2026-12-13 · SDS 1.1

Reorganized the local SDS around the five chapters in the Eclipse example. Added an unsigned declaration, an approval page, preliminary summaries, abbreviations and a linked use case index. Moved the use case models and the logical evidence model into Chapter 3. Moved the traceability matrix into Chapter 5 and added the business rule checks. The earlier release remains available. No software, requirement or measured result changed. See [[Session Handover]].

## 2026-12-13 · SDS 1.0

Completed the design, implementation, testing and traceability chapters. Added the paired unchanged-procedure control and six measured offline comparisons in response to the SRS feedback. Added the synthetic reference and two test transcripts under `Reports/Verification/` with byte-preserving Git settings. The Word and PDF report copies remain local with the institutional materials. No application behavior or formal requirement changed. See [[Testing Strategy]] and [[Session Handover]].

## 2026-12-13 SDS planning draft

Added a [report plan](<../../Resources/Planning/SigmaAssure SDS - Readiness and Report Plan.docx>) and proposed the unchanged Chainsaw comparison and automated verification register in [[Testing Strategy]]. Current software, formal requirements and historical test results are unchanged.

## 2026-12-13 · M03 evidence integration

- Restricted the original host and guest scripts to the fixed marker, pinned prerequisites and recorded rollback failures. See ADR-026 in [[Architecture Decision Records]].
- Added **Lab runs**, multipart intake, schema 11, immutable pair storage, original-file downloads and review warnings. See [[API Architecture]] and [[Windows Lab Controller]].
- Updated module coverage and documented the differences between recorded guest runs and offline integration tests in [[Test Cases]].

## 2026-12-13 · M03 Windows lab controller

- Added `lab/m03` with the VMware `vmrun` run controller, guest runner, setup scripts, guest configuration record and pinned Sysmon config.
- Recorded ADR-025 for the hypervisor and guest transport, and added the owning note [[Windows Lab Controller]].
- Updated M03 coverage, pending handoffs to M04 and M05, and the test evidence. See [[Session Handover]].

## 2026-12-12 · Detection runs and revision evidence

- Added a workspace for local Sysmon JSON uploads, pinned Chainsaw results and a filterable comparison of exact saved revisions.
- Added schema 10, run and input downloads and interrupted-request recovery. Recorded the input contract, M09/M10 coverage and acceptance follow-ups in [[Offline Detection Runs]].
- Updated the manual walkthrough, Chrome evidence and regression results. See [[Test Cases]] and [[Session Handover]].

## 2026-12-11 · Offline rule relationships

- Added the scoped typed IR and bounded Z3 comparison engine for saved process-creation rules.
- Added **Compare rule logic** in Studio Conditions and schema 9 persistence for revision-pinned relationship evidence.
- Verified all five M02 requirements on 36 independent semantic fixtures and the Chrome workflow. See ADR-023 and [[Test Cases]].

## 2026-12-11 · Pinned corpus and matcher inventory

- Added exact manifest verification for SigmaHQ's pinned process-creation folder and schema 8 evidence tables.
- Added exact-revision Chainsaw load checks with pinned binary, mapping and fixture. Exposed separate static and matcher results and exported structured reasons.
- Verified all five M01 requirements against the official corpus and benign fixtures. See ADR-022 and [[Test Cases]].

## 2026-12-11 · Workspace redesign

- Refreshed Overview, Rule Library, Rule Studio and the revision diff in Light and Dark.
- Added real 7-, 14- and 30-day charts, validation and severity drill-downs, and revision-backed platform, Sigma status and ATT&CK facets. Schema 7 backfills the metadata and preserves previous evidence.
- Gave YAML the main Studio pane alongside Properties. Added the Windows logo for Windows rules. Validation and the interactive condition tree have dedicated tabs. See ADR-021 in [[Architecture Decision Records]].

## 2026-12-11 · Windows process-creation profile v4

- Added `base64offset|contains` and `fieldref` to M01 static eligibility.
- Verified that all 1,193 files in the pinned process-creation folder passed the Chrome reimport. Recorded ADR-020 and updated the reproduction steps in [[Feature Map and Manual Test Guide]].

## 2026-12-11 · Windows process-creation profile v3

- Added `contains|windash`, `re` and `re|i` to the M01 static profile. The saved and current validation distinction from ADR-017 applies to v3.
- Verified 1,188 of 1,193 files passed in the Chrome reimport. Recorded the implementation in ADR-019 and updated the walkthrough in [[Feature Map and Manual Test Guide]].

## 2026-12-11 · Profile v2 and rule workspace controls

- Added static `contains|all` and scalar `null` support. Schema 6 records active profile assessments and retains original validation evidence.
- Added visible folder-import progress and a searchable, paginated Studio picker. Removed creation and import actions from Overview and added removal beside each saved view.
- Extended the Library selection toolbar to confirm one soft deletion across all active pages. See ADR-017 and ADR-018 in [[Architecture Decision Records]].

## 2026-12-11 · Bulk SigmaHQ folder import

- Added recursive YAML import and filterable **Passed**, **Outside profile** and **Failed** results in the Rule Library, with diagnostics and JSON download.
- Added bounded intake batches and SQLite schema 5 for paths, reported commits and Sigma metadata linked to the original revision. Existing filename and byte-hash identity remains in use.
- Updated M01 traceability, the manual walkthrough and [[Architecture Decision Records]]. See [[Test Cases]] for validation evidence.

## 2026-12-11 · Library selection controls and test guide

- Added confirmed deletion beside Export for checked Library rows. Version 4 keeps read-only history, clears stars during removal and restores an exact deleted import on reimport.
- Changed selected stars to yellow in both themes and recorded the module coverage and user checks in [[Feature Map and Manual Test Guide]] and ADR-015.

## 2026-12-11 · Field mapping and ATT&CK tag review

- Added Sysmon Process Create field coverage, selector provenance and casing hints to draft and saved-revision validation.
- Added offline validation against Enterprise ATT&CK 20.1 and recorded the versioned reference decision in ADR-014. Updated Studio setup and [[Test Cases]].

## 2026-12-11 · Light default and cobalt workspace

- Made Light the initial theme and retained browser-local theme selection. Updated the accent to cobalt and applied the requested dark sidebar and dashboard colors. Recorded ADR-013.

## 2026-12-11 · Slate-blue light and dark themes

- Removed the decorative stripe from the current navigation item. Applied slate-blue accents with light and dark palettes across the workspace, charts, and editor. Added a theme switch that remembers the current browser's preference. Recorded the visual update in ADR-012.

## 2026-12-11 · Graphite and red review workspace

- Added Overview with library charts and drill-downs, saved views, integrated rule search, server-side filters and sorting, stars and JSON selection export.
- Added source-linked duplication, named conditions and direct revision links in Studio. Retired the synthetic replay UI, routes and evaluator.
- Added schema 3 and recorded the current decision and formal scope boundary in ADR-011. See [[Frontend Architecture]], [[API Architecture]] and [[Test Cases]].

## 2026-12-11 · Analytical workspace and preview recovery

- Reworked the shared navigation, Library charts, Studio replay summary, source panels and authoring dialogs around one visual system. Added 7- and 14-day activity ranges, per-day selection and coverage percentages.
- Fixed stale-preview initialization. The Studio checks the live API before replay and the Library reports unavailable chart data. The previews on ports 8000 and 8766 were restarted using their existing databases.
- Recorded ADR-010 and Chrome regression checks for the build, charts, authoring and replay. See [[Test Cases]] and [[Session Handover]].

## 2026-12-11 · Rule Library and instructor replay

- Redesigned the Library shell, added an interactive validation breakdown and 14 days of rule creation activity, and made the inspector contextual.
- Added the Rule Studio replay workspace and fixed synthetic dataset. Added expected and observed case results, evidence inspection, YAML diffs and replay outcome charts.
- Recorded the implementation and fixture boundary in ADR-009, [[API Architecture]] and [[Rule Engineering Studio]].

## 2026-12-11 · Rule Engineering Studio

- Added create and edit flows with syntax highlighting and validation before saving.
- Migrated local imports to stable rule identities and immutable revisions. Added revision history and side-by-side source comparison.
- Verified upstream imports, latest revision search, stale-save handling and workspace migration. Recorded ADR-008 and the current Studio API contracts.

## 2026-12-11 · First application slice

- Added FastAPI, React, versioned SQLite initialization, pinned dependencies and reproducible local startup.
- Added one-rule file and paste intake, validation preview, persistent import diagnostics, search and source inspection.
- Adopted the GitHub-hosted Attio reference for a distinct SigmaAssure design system. See [[Frontend Architecture]] and ADR-006/ADR-007 in [[Architecture Decision Records]].

## 2026-12-11 · Private GitHub publication workflow

- **Development workflow.** Added automatic GitHub publication after each verified change in `AGENTS.md`, [[Development Setup]] and [[Documentation Governance]].
- **Validation.** Hosted CI checks the published vault without the institutional Word originals. The default local validator still checks all Word links and reconciles the extension IDs against the local SRS.

## 2026-12-11 · Scope v1.1, SRS v1.3 and knowledge base baseline

- **Scope §§3, 6–8, 10–14.** Added extension objectives, requirements and design boundaries for the Studio, local drafting, same-event library replay, and mapping/Sysmon comparison. Added responsibilities, proposed UI and activities within the existing 24-week plan.
- **SRS §§1–6, Appendices A, D and E.** Added three use cases, seven traceable functional requirements, four quality requirements, new events and business rules, component data flows, revised interfaces, evidence entities and seven acceptance checks.
- **Both.** Reconciled module ownership to the newer SRS as a working allocation. Preserved the original files as well as baseline identifiers, original benchmark thresholds and embedded baseline figures. Added the review status to the versions in circulation.
- **Knowledge.** Established linked requirements, design, decisions, risks, testing, state, progress and handover. Added cross-agent entry points, documentation tooling and CI configuration.

See [[Project Scope]], [[Architecture Decision Records]], [[Meeting Notes]] and [[Progress Log]]. Record future changes with their date, requirement or decision IDs, affected sources and actual verification.
