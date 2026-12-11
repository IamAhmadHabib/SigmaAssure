---
status: current
last-updated: 2026-12-11
tags:
  - sigmaassure
  - project-memory
  - technical-debt
---

# Known Issues

| ID | State | Issue and exit evidence |
| --- | --- | --- |
| KI-01 | Open | No verified guest, matcher mapping or live acceptance baseline. Record guest build, reset evidence and a successfully detected benign baseline. |
| KI-02 | Open | Hypervisor, guest transfer method, matcher and mapping remain undecided. Capture compatibility checks before freezing them. |
| KI-03 | Open | 8 GB host feasibility, available disk, model peak memory and latency require measurement. |
| KI-04 | Open | Selection bias and benign-case relevance require a curated labeling and exclusion ledger before evaluation. |
| KI-05 | Open | Module ownership conflicts reconciled to newer SRS. Record team and supervisor confirmation. |
| KI-06 | Resolved 2026-12-11 | Private GitHub repository connected and the first hosted validation passed on `acc560e`. See [[Development Setup]] for the run. |
| KI-07 | Open | Institutional sign-off on Scope v1.1/SRS v1.3 extensions has not been recorded. The embedded similarity reports are historical. Obtain the current reports required for formal submission. |
| KI-08 | Historical | The earlier preview could serve a newer bundle with an older replay API on port 8766. This was verified and resolved at that milestone. The replay routes were retired under ADR-011. See [[Test Cases]] and [[Development Setup]]. |

Add observed reproduction evidence, impact, status and resolving commit or evidence ID as work proceeds. See [[Risk Assessment]], [[Pending Tasks]] and [[Session Handover]].
