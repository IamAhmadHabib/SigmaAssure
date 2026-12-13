---
status: current
last-updated: 2026-12-13
tags:
  - sigmaassure
  - modules
  - ownership
---

# Module Overview

The version 1.2 SRS allocations are the working basis for both amended documents. Confirm the four reconciled assignments with the team and supervisor. Every member has four primary modules.

| Module | Owner | Main dependencies and outputs |
| --- | --- | --- |
| M01 Corpus intake | Muhammad Ahmad | Sigma YAML, local and upstream identity, parsed inventory and eligibility |
| M02 Formal relationships | Muhammad Ahmad | M01 and common profile → Boolean IR, Z3 classifications and abstract models |
| M03 Guest controller | Syed Zurriat Hussain | Approved manifest and configuration → clean run, time and reset facts |
| M04 Attribution | Muhammad Ahmad | M03/Sysmon → original logs, event references, attribution and health |
| M05 Manifests and oracles | Muhammad Junaid | Clean guest record → independently verified effect and freshness |
| M06 Finite candidate model | Muhammad Junaid | Approved configured procedure → bounded states and dependency checks |
| M07 Search budget | Muhammad Junaid | M05–M06 and M09 outcomes → bounded experiment history |
| M08 Witness reduction | Syed Zurriat Hussain | Existing recorded outcomes and validation contract → qualified reduction labels |
| M09 Matching/replay | Syed Zurriat Hussain | M01/M04 and mapping → load statuses, matches and case evidence |
| M10 Evidence/API | Syed Zurriat Hussain | Versioned records and artifacts → recoverable linked evidence |
| M11 Dashboard and Studio | Muhammad Ahmad | M01/M02/M09/M10 → authoring, evidence, diagnostics, reports |
| M12 Evaluation | Muhammad Junaid | Frozen fixtures, runs and comparisons → metrics and reproducibility package |

The [[Rule Engineering Studio]] uses M01, M02, M09, M10 and M11. [[AI Integration]] adds a local draft adapter. [[Change Assessment]] uses M04, M09–M12 and M01/M02 where library analysis needs them. Module status and current handoffs are in [[Current Project State]] and [[Pending Tasks]].

M01 verifies the pinned local SigmaHQ process-creation tree and reports static and Chainsaw load outcomes separately. M10 stores paths, commit proof, versioned eligibility and matcher evidence on immutable revisions. M11 shows progress, filterable results, original revision links and structured export. See [[Functional Requirements]], [[API Architecture]] and [[Test Cases]].

M02 compares exact saved revisions offline using the shared Windows process-creation domain. It tests individual satisfiability before shared or exclusive regions, verifies abstract models independently and persists results or explicit uncertainty. All five M02 requirements passed the 36-fixture acceptance set. See [[Feature Map and Manual Test Guide]] and ADR-023 in [[Architecture Decision Records]].

M03 uses VMware Workstation with a fixed marker and clean snapshot. M10 stores original M03 files and M11 displays the checks in **Lab runs**. M04 has partial capture health and EVTX retention. Process attribution, formal M05 approvals and safe live cancellation remain open. See [[Windows Lab Controller]] and ADR-025/026 in [[Architecture Decision Records]].

M09 and M10 provide [[Offline Detection Runs]]. One pinned matcher scans a shared JSON input against one saved revision or both versions in a pair. The resulting matches, skips, failures, evidence download and immutable inputs are available through M11. Captured-event attribution and controlled experiment evidence remain open. See [[Current Project State]] and [[Test Cases]].

[[Feature Map and Manual Test Guide]] lists runnable features, partial coverage and pending requirements against the five baseline requirements for each module.
