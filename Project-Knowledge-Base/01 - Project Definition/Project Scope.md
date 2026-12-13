---
status: current
last-updated: 2026-12-14
tags:
  - sigmaassure
  - requirements
---

# Project Scope

## Requirement authority

The original [Scope v1.0](../../Baseline-Documents/SigmaAssure%20Scope%20v1.0.docx) and [SRS v1.2](../../Baseline-Documents/SigmaAssure%20SRS%20v1.2.docx) preserve the original baseline. The historical committee comment is in SRS v1.2. [Scope v1.1](../../SigmaAssure%20Final%20Scope.docx) and [SRS v1.3](../../SigmaAssure%20Final%20SRS.docx) document the team-approved extensions. Institutional approval of the extensions is pending.

The private repository contains the two current root copies from `ad82842`. On 14 December 2026 the owner requested a team set in `Reports/` comprising [Scope 1.1](<../../Reports/SigmaAssure Final Scope.docx>), [SRS 1.3](<../../Reports/SigmaAssure Final SRS.docx>) and [SDS 1.2](<../../Reports/SigmaAssure Final SDS v1.2.docx>). The first two match the root copies. The reports contain student identifiers. The historical baseline remains local. See [[Known Issues]] and [[Session Handover]].

## Boundaries

The supported model focuses on single-event Windows process_creation rules under a declared Boolean/string profile. The baseline uses a pinned SigmaHQ corpus, one frozen Windows build, one worker, a recorded Sysmon configuration and a pinned Chainsaw binary and mapping. Experiments use approved lab procedures and independently checked effects. Report scope, unsupported constructs, evidence uncertainty and search limits with every claim.

The Studio adds versioned local rules. Library comparisons use a single pinned recording set. Mapping comparisons vary the mapping on identical evidence. Sysmon comparisons vary configuration and use paired attributable recordings of a benign reference action. The original benchmark retains SigmaHQ provenance. Additional log sources, correlation, complete regex support, production deployment, cloud LLM dependence and model training are outside the current delivery boundary. See [[Functional Requirements]], [[Security Architecture]] and [[Implementation Roadmap]].
