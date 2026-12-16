---
status: current
last-updated: 2026-12-16
tags:
  - sigmaassure
  - requirements
---

# Project Scope

## Requirement authority

The original [Scope v1.0](../../Resources/Archive/Baseline-Documents/SigmaAssure%20Scope%20v1.0.docx) and [SRS v1.2](../../Resources/Archive/Baseline-Documents/SigmaAssure%20SRS%20v1.2.docx) preserve the original baseline. The historical committee comment is in SRS v1.2. [Scope v1.1](../../Reports/SigmaAssure%20Final%20Scope.docx) and [SRS v1.3](../../Reports/SigmaAssure%20Final%20SRS.docx) document the team-approved extensions. Institutional approval of the extensions is pending.

The three owner-authorized documents in `Reports/` are the current team copies, including [SDS 1.2](<../../Reports/SigmaAssure Final SDS v1.2.docx>). Identical root copies were archived locally on 16 December. The original baseline and earlier exports stay local. Keep access restricted because the reports contain student identifiers. See [[Known Issues]] and [[Session Handover]].

## Boundaries

The supported model focuses on single-event Windows process_creation rules under a declared Boolean/string profile. The baseline uses a pinned SigmaHQ corpus, one frozen Windows build, one worker, a recorded Sysmon configuration and a pinned Chainsaw binary and mapping. Experiments use approved lab procedures and independently checked effects. Report scope, unsupported constructs, evidence uncertainty and search limits with every claim.

The Studio adds versioned local rules. Library comparisons use a single pinned recording set. Mapping comparisons vary the mapping on identical evidence. Sysmon comparisons vary configuration and use paired attributable recordings of a benign reference action. The original benchmark retains SigmaHQ provenance. Additional log sources, correlation, complete regex support, production deployment, cloud LLM dependence and model training are outside the current delivery boundary. See [[Functional Requirements]], [[Security Architecture]] and [[Implementation Roadmap]].
