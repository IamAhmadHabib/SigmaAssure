---
status: current
last-updated: 2026-12-11
tags:
  - sigmaassure
  - project-memory
  - tasks
---

# Pending Tasks

| Priority | Task | Lead and completion evidence |
| --- | --- | --- |
| P0 | Confirm module ownership and submit extension changes through the project approval process | All. Record confirmation and decision or feedback. |
| P0 | Verify the controlled benign Windows baseline for formal scope | M03/M04/M05/M09. Link reset, effect and EVTX evidence, and confirm the matcher work with the team. |
| P1 | Freeze event, rule-revision, case and matcher snapshot contracts | M01/M09/M10/M11. Validate positive and negative fixtures. |
| P1 | Verify pinned corpus identity and complete rule load inventory | Next M01 implementation slice. Close FR-01.1 by checking folder-relative paths and file hashes against an approved pinned manifest. Close FR-01.4 by joining a pinned matcher's load, skip and error results to exact saved revisions. Begin with benign positive and negative Sysmon fixtures. See [[Test Cases]]. |
| P1 | Verify formal and matcher handling of admitted selectors | M02/M09. Use benign cases to verify conjunction over substring lists, null and missing-field handling, windash variants, regex case handling, Base64 substrings and field comparisons against a pinned mapping. Static eligibility and display are implemented under ADR-017, ADR-019 and ADR-020. |
| P1 | Verify the pinned field map on the controlled benign Windows baseline | M11 with M04/M09. Record observed field availability separately from the static check delivered for VT-23. |
| P1 | Reconcile FR-EX.03 and VT-24 after the product replay removal | Team and supervisor. Record any approved formal scope change before restoring a replay workflow in the product. |
| P1 | Verify formal comparison plans and data dependencies with the team | M04/M09–M12. Preserve the recorded VT-26–VT-28 objectives and clarify the interfaces needed after ADR-011. |
| P1 | Pilot 3B and 7B local rule drafting and select a digest | M11 with M12. Record quantized model comparisons and VT-25. |
| P2 | Freeze benchmark, run final comparisons and prepare independent reproduction package | All. Meet [[Objectives]] and publish measured outcomes. |

Open design selections include lab transport, matcher mapping, replay schemas, model digest and resource budgets. Move completed items into [[Progress Log]] with evidence and retain inactive ideas in [[Research Notes]]. See [[Implementation Roadmap]] and [[Known Issues]].

The reference-led Light and Dark workspace is complete under ADR-021, with browser verification in [[Test Cases]].

Use [[Feature Map and Manual Test Guide]] to distinguish the current baseline module coverage from the pending experiment, evaluation and local drafting work.
