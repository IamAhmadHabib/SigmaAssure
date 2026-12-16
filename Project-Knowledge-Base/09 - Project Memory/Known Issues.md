---
status: current
last-updated: 2026-12-17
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
| KI-10 | Open | The integrated M03 controller blocks free commands and accepts only a marker. Safe live cancellation, host-side VMware call deadlines, negative preflight, next-run cleanliness and approved M05 execution still need evidence. See [[Windows Lab Controller]]. |
| KI-03 | Open | 8 GB host feasibility, available disk, model peak memory and latency require measurement. |
| KI-04 | Open | Selection bias and benign-case relevance require a curated labeling and exclusion ledger before evaluation. |
| KI-05 | Open | Module ownership conflicts reconciled to newer SRS. Record team and supervisor confirmation. |
| KI-06 | Resolved 2026-12-11 | Private GitHub repository connected and the first hosted validation passed on `acc560e`. See [[Development Setup]] for the run. |
| KI-07 | Open | Institutional sign-off on Scope v1.1/SRS v1.3 extensions has not been recorded. The embedded similarity reports are historical. Obtain the current reports required for formal submission. |
| KI-11 | Open | The original upload `ad82842` placed Scope and SRS at the root. On 2026-12-14 the owner explicitly requested the three current Word reports under `Reports/` in the private repository. The identical root copies went to the local archive on 16 December. Earlier Git history retains those files. Review access and retention of the student identifiers before sharing the repository more widely. See [[Project Scope]]. |
| KI-08 | Historical | The earlier preview could serve a newer bundle with an older replay API on port 8766. This was verified and resolved at that milestone. The replay routes were retired under ADR-011. See [[Test Cases]] and [[Development Setup]]. |
| KI-09 | Open | M02 Base64 offset and Unicode windash hit the 4,000 ms fixture budget on the unchanged merge and after integration. One later run also timed out on contains-all. Each resolved as expected in a separate 20 s diagnostic. The 13 December SDS run passed all 58 methods at the original budget. On 16 December a Studio comparison timed out at the separate 1,800 ms UI default and resolved on retry. On 17 December two backend rehearsals timed out on Base64 offset. It resolved in the longer diagnostic. The separate Studio demo succeeded. See [[Test Cases]] and [[Development Setup]]. |

**17 December · KI-09 follow-up.** Studio now requests 5,000 ms. Two fixture pairs resolved at the longer budget. Four sampled saved pairs still exhausted it, including at the shared-region query and at individual-rule satisfiability. See [[Test Cases]] for the compared cases.

**17 December · ADR-028 follow-up.** Studio now gives each query 15,000 ms. In Chrome the Whoami shared-region check still timed out. Both exclusive checks returned verified abstract models with their own limits. KI-09 remains open. See [[Test Cases]].

Add observed reproduction evidence, impact, status and resolving commit or evidence ID as work proceeds. See [[Risk Assessment]], [[Pending Tasks]] and [[Session Handover]].
