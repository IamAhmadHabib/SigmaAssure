---
status: current
last-updated: 2026-12-17
tags:
  - sigmaassure
  - project-memory
  - status
---

# Current Project State

**Presentation and workspace launchers · 17 December 2026.** The Windows test menu supports individual backend methods, a controlled timeout demonstration, and the full suite. The main launcher reopens a healthy workspace on the selected port or opens the browser after a fresh startup. See [[Development Setup]] and [[Test Cases]].

**Rule comparison explanations · 17 December 2026.** Rule Studio shows **Both rules**, **Left only** and **Right only**. For each possible region it displays one hypothetical event and both rules' outcomes and decisive conditions. The saved evidence still includes the solver's internal checks. See [[Frontend Architecture]] and [[Test Cases]].

**Demo workflows · 17 December 2026.** The Library displays saved Chainsaw load counts. Rule Studio has distinct Light and Dark Venn colors and a set of [verified comparison pairs](<../07 - Testing/Feature Map and Manual Test Guide.md#verified-demo-pairs>). Both complete M03 report and EVTX pairs are saved in the default local workspace. Detection runs can use the built-in synthetic sample or JSON derived on Windows from a private pilot capture. See [[Windows Lab Controller]], [[Offline Detection Runs]] and [[Test Cases]].

**Rule Studio · 17 December 2026.** **Compare rule logic** uses `process-creation-strings-v2` and supports a bounded subset of Sigma regex. Each solver query has a 15-second limit. The comparison shows a themed Venn diagram of the recorded shared and exclusive results. See ADR-028, ADR-029, [[Test Cases]] and KI-09 in [[Known Issues]].

**SDS presentation, 17 December 2026.** Present `Reports/SigmaAssure SDS Presentation - Evaluation.pptx`. The editable 19-slide deck expands the SRS responses, shows observed results in the traceability table and gives the complete dashboard more space. The previous local deck and earlier Spaces revision are superseded. [[Session Handover]] gives the slide order and timings. [[Development Setup]] covers slide 17 and the offline viewer. Both new backend runs passed 57 of 58 methods due to a solver timeout. See [[Test Cases]] and [[Known Issues]] KI-09. The synthetic examples remain distinct from the Windows controller pilots and planned M12 study.

**16 December 2026.** [Code](../../Code/README.md) is the application working directory. [[Development Setup]] describes the default and presentation launchers. The two existing database files in `data/` are unchanged. [[Project Scope]] identifies the current Word documents in `Reports/`. The directory change preserves the implementation status and scope below.

**SDS 1.2, 14 December 2026.** The team shares the current Scope, SRS and SDS Word documents in the private repository under `Reports/`. Use the Word version of SDS 1.2 for the latest revision dates. The local PDF predates those edits. Chapter 3 contains the design models for all 12 modules, Chapter 4 records implementation at `b426b1b` and §5.5 traces all 100 requirements. See [[Session Handover]] for document checks and [[Test Cases]] for the original test observations. The team still needs to review the declaration, confirm the progress calculation with the supervisor and check submission status. No live M12 benchmark results have been reported.

**As of 2026-12-13.** The workspace has source-backed Overview charts, a filterable Library and a rule authoring and review Studio. Detection runs execute saved revisions on a shared Sysmon JSON artifact and retain the evidence. The M03 controller produced two repeatable runs, each with an original Sysmon EVTX, on a clean VMware Windows guest. The approved experiment milestones for attributed telemetry, oracle checks, collateral analysis, model inference and benchmark evaluation remain pending.

| Area | State | Evidence |
| --- | --- | --- |
| Scope and SRS | Updated. Original baseline archived. Team extension approved, institutional approval pending. | [[Changelog]] and [[Project Scope]] |
| Studio, library impact, telemetry comparison | Authoring, validation, saved revisions, duplication, visual conditions and static field and tag review implemented. Formal comparison plans require scope reconciliation after ADR-011. | [[Functional Requirements]] and [[Rule Engineering Studio]] |
| App source and tests | FastAPI and React support Overview charts, filtered views, stars and the rule review workspace. | [[Development Setup]], [[API Architecture]] and [[Test Cases]] |
| M01 corpus intake | All five baseline requirements implemented and tested. Verified all 1,193 pinned files against the manifest and static profile v4. Chainsaw 2.16.5 loaded 1,105 directly and 87 via compatibility. One `fieldref` rule was skipped. | [[Functional Requirements]], [[Feature Map and Manual Test Guide]] and [[Test Cases]] |
| M02 formal relationships | All five implemented offline. The initial 36 fixtures passed. KI-09 documents variable solver timeouts in later regression runs. | [[Backend Architecture]], [[Known Issues]] and [[Test Cases]] |
| M03 guest controller | Three requirements implemented for the pilot and two partial. Zurriat reported two runs on `802db9a`. The integrated version limits execution to a marker and records failed rollback. Live retesting, safe cancellation and approved M05 manifests remain open. | [[Windows Lab Controller]] and [[Test Cases]] |
| M04 telemetry | Two partial requirements for export health and original EVTX storage. The app checks the supplied files. Event decoding, window selection and attribution are pending. | [[Windows Lab Controller]] and [[Functional Requirements]] |
| M09 offline matching | 2 baseline requirements implemented, 2 partial and 1 pending. Run pinned Chainsaw on one exact saved revision or compare two of the same rule. | [[Offline Detection Runs]] and [[Test Cases]] |
| M10 evidence repository | All five baseline requirements partially covered. Schema 11 retains exact lab reports and captures in addition to offline detection evidence. M11 shows both workflows separately. | [[Database Design]] and [[API Architecture]] |
| Knowledge base and validator | Implemented locally | [[Documentation Governance]] and [[Progress Log]] |
| GitHub workflow | Verified changes and scoped vault updates publish together after each task. The project owner authorized the configured public origin on 17 December. | [[Development Setup]] and [[Known Issues]] |
| Original live and formal experiments | Guest pilot runs recorded. Oracle, attribution and detected baseline pending. | [[Testing Strategy]] and [[Windows Lab Controller]] |
| Hardware and local model | Proposal 8 GB baseline and one 16 GB-class workstation observed. The M03 guest (2 vCPU, 4 GB) runs on the lab laptop under VMware. Inference measurements pending. | [[AI Integration]] and [[Windows Lab Controller]] |

The baseline coverage estimate is **36.7%** across 60 functional requirements. Fifteen implemented and fourteen partial requirements give 22 equivalents with half credit for the partials. Thirty-one remain pending. Counting all seven extensions in the denominator gives **32.8%** across 67 requirements. The added point since the M03 pilot covers parts of FR-04.4 and FR-04.5. This is an implementation estimate, separate from formal acceptance. See [[Feature Map and Manual Test Guide]].

Start a resumed session at [[Session Handover]]. The app entry points are [backend/main.py](../../Code/backend/main.py) and [frontend/src/main.tsx](../../Code/frontend/src/main.tsx). See [[Development Setup]] for setup, build and test commands.

See [[Feature Map and Manual Test Guide]] for the current baseline coverage against all 12 SRS modules and walkthroughs for the runnable features.
