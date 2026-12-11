---
status: current
last-updated: 2026-12-12
tags:
  - sigmaassure
  - project-memory
  - status
---

# Current Project State

**As of 2026-12-12.** The workspace has source-backed Overview charts, a filterable Library and a rule authoring and review Studio. Detection runs execute saved revisions on a shared Sysmon JSON artifact and retain the evidence. The approved experiment milestones for attributed telemetry, collateral analysis, model inference and benchmark evaluation remain pending.

| Area | State | Evidence |
| --- | --- | --- |
| Scope and SRS | Updated. Original baseline archived. Team extension approved, institutional approval pending. | [[Changelog]] and [[Project Scope]] |
| Studio, library impact, telemetry comparison | Authoring, validation, saved revisions, duplication, visual conditions and static field and tag review implemented. Formal comparison plans require scope reconciliation after ADR-011. | [[Functional Requirements]] and [[Rule Engineering Studio]] |
| App source and tests | FastAPI and React support Overview charts, filtered views, stars and the rule review workspace. | [[Development Setup]], [[API Architecture]] and [[Test Cases]] |
| M01 corpus intake | All five baseline requirements implemented and tested. Verified all 1,193 pinned files against the manifest and static profile v4. Chainsaw 2.16.5 loaded 1,105 exact revisions and rejected 88 with recorded reasons. | [[Functional Requirements]], [[Feature Map and Manual Test Guide]] and [[Test Cases]] |
| M02 formal relationships | All five baseline requirements implemented offline. All 36 fixtures passed the initial acceptance run. The later full regression had two fixture timeouts, and the Base64 offset timeout reproduced on the previous commit. | [[Backend Architecture]], [[Known Issues]] and [[Test Cases]] |
| M09 offline matching | 2 baseline requirements implemented, 2 partial and 1 pending. Run pinned Chainsaw on one exact saved revision or compare two of the same rule. | [[Offline Detection Runs]] and [[Test Cases]] |
| M10 evidence repository | All 5 baseline requirements partially covered. Schema 10 registers exact input bytes, versioned run evidence, pair lineage, export and interruption recovery. | [[Database Design]] and [[API Architecture]] |
| Knowledge base and validator | Implemented locally | [[Documentation Governance]] and [[Progress Log]] |
| GitHub workflow | Private `main` published and the first hosted check passed. Verified changes and vault updates are published together after each task. | [[Development Setup]] and [[Known Issues]] |
| Original live and formal experiments | Pending pilot | [[Testing Strategy]] |
| Hardware and local model | Proposal 8 GB baseline and one 16 GB-class workstation observed. Actual inference and VM measurements pending. | [[AI Integration]] |

The baseline implementation estimate is **28.3%** across 60 functional requirements. Twelve are implemented, ten partial and 38 pending. Equal weighting and half credit for partials give 17 requirement-equivalents. Using the same numerator with all seven extension requirements included in the denominator gives a conservative **25.4%** across 67 requirements. See [[Feature Map and Manual Test Guide]].

Start a resumed session at [[Session Handover]]. The app entry points are [backend/main.py](../../backend/main.py) and [frontend/src/main.tsx](../../frontend/src/main.tsx). See [[Development Setup]] for setup, build and test commands.

See [[Feature Map and Manual Test Guide]] for the current baseline coverage against all 12 SRS modules and walkthroughs for the runnable features.
