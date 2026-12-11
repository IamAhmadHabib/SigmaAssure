---
status: current
last-updated: 2026-12-11
tags:
  - sigmaassure
  - requirements
  - workflow
---

# Use Cases

The SRS §3.3 defines UC-01–UC-13 for corpus import, eligibility, formal rule comparison, procedure registration, experiments, evidence, cancellation, replay and benchmark review.

| ID | Actor and entry | Observable result |
| --- | --- | --- |
| UC-14 | Analyst opens Studio, creates or imports a rule, optionally requests a draft | Saved local revision, condition view or diagnostics, reviewer action and per-case outcomes with evidence |
| UC-15 | Analyst selects current/proposed snapshots and frozen labeled cases | Gains, losses, overlap, changed noisy cases and unresolved comparisons attributable to recorded inputs |
| UC-16 | Researcher selects a mapping change or Sysmon configuration change | Paired comparison with raw field and mapping availability, detections and evidence links |

UC-14 supports manual work when inference is unavailable. UC-15 holds case inputs and matcher settings fixed. UC-16 flags changes in unrelated material settings or missing input evidence. See [[Access Control]], [[Frontend Architecture]], [[API Architecture]] and [[Test Cases]].
