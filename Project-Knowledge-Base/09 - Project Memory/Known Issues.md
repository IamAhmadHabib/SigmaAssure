---
status: current
last-updated: 2026-12-13
tags:
  - sigmaassure
  - project-memory
  - technical-debt
---

# Known Issues

| ID | State | Issue and exit evidence |
| --- | --- | --- |
| KI-01 | Open | Guest build and reset evidence are recorded in [[Windows Lab Controller]]. An attributed EVTX and a successfully detected benign baseline are still pending. |
| KI-02 | Open | Hypervisor and guest transfer method were selected 2026-12-13 under ADR-025 (VMware Workstation and `vmrun` guest operations). The attributed EVTX mapping remains pending. The JSON run records the pinned Chainsaw and JSON mapping. See [[Offline Detection Runs]]. |
| KI-10 | Open | M03 accepts any `-TestCommand`, and its cancellation path is untested. Close when only approved M05 manifests run and a Ctrl+C run records `CANCELLED` with a verified rollback. See [[Windows Lab Controller]]. |
| KI-03 | Open | 8 GB host feasibility, available disk, model peak memory and latency require measurement. |
| KI-04 | Open | Selection bias and benign-case relevance require a curated labeling and exclusion ledger before evaluation. |
| KI-05 | Open | Module ownership conflicts reconciled to newer SRS. Record team and supervisor confirmation. |
| KI-06 | Resolved 2026-12-11 | Private GitHub repository connected and the first hosted validation passed on `acc560e`. See [[Development Setup]] for the run. |
| KI-07 | Open | Institutional sign-off on Scope v1.1/SRS v1.3 extensions has not been recorded. The embedded similarity reports are historical. Obtain the current reports required for formal submission. |
| KI-08 | Historical | The earlier preview could serve a newer bundle with an older replay API on port 8766. This was verified and resolved at that milestone. The replay routes were retired under ADR-011. See [[Test Cases]] and [[Development Setup]]. |
| KI-09 | Open | The M02 Base64 offset and Unicode windash fixtures reached their 4,000 ms solver budgets in the final regression run. The Base64 offset timeout also reproduced in a clean archive of pre-change commit `32f0265`. The engine recorded unresolved outcomes. See [[Test Cases]]. |

Add observed reproduction evidence, impact, status and resolving commit or evidence ID as work proceeds. See [[Risk Assessment]], [[Pending Tasks]] and [[Session Handover]].
