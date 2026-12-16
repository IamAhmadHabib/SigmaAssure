---
status: current
last-updated: 2026-12-17
tags:
  - sigmaassure
  - project-memory
  - tasks
---

# Pending Tasks

| Priority | Task | Lead and completion evidence |
| --- | --- | --- |
| P0 | Rehearse the SDS presentation together | Team. Use the revised 19-slide PowerPoint and keep its companion viewer beside it. Confirm the official group slot, then check the projector, especially the requirement IDs on slide 7 and the logical ERD on slide 12. Time the handoffs in [[Session Handover]] and the demo on 17 using [[Development Setup]]. In the live Studio, use the Venn diagram to explain the shared and exclusive results. |
| P0 | Review SDS 1.2 with the supervisor | Team. Use the shared Word file in `Reports/` and refresh the PDF before distributing it. Check the declaration on i and approval page on ii. Confirm the contributions, partial credit and three pilot items in §4.1. Review the supporting evidence in Chapter 5, confirm portal status and follow the required review and submission process. See [[Session Handover]] and [[Testing Strategy]]. |
| P0 | Confirm module ownership and submit extension changes through the project approval process | All. Record confirmation and decision or feedback. |
| P0 | Verify the controlled benign Windows baseline for formal scope | M03/M04/M05/M09. The M03 reset and EVTX runs are recorded in [[Windows Lab Controller]]. Next, link attribution and effect evidence and confirm the matcher work with the team. |
| P0 | Agree the first M05 manifest and oracle step with M03 | M03 with M05. Run both approved benign cases twice from `clean-baseline` with a `verify` phase before export. |
| P0 | Requalify the updated marker controller | Zurriat. Run two clean pilots, stale preflight, timeout and live Ctrl+C on the approved VM. Record rollback and the next clean run. Confirm the active config and address stuck VMware calls before formal acceptance. See [[Windows Lab Controller]]. |
| P1 | Inspect and attribute real M03 exports | Ahmad with Zurriat. Privately transfer both original `run.json` and `sysmon.evtx` pairs. Import them through **Lab runs** and compare IDs and digests. Establish roots, descendants and ambiguity using the actual capture, guest clock and PID. |
| P1 | Extend the frozen offline event contract to attributed captures | M04/M09/M10. Carry the measured event set, source revision, mapping, reset and effect evidence together. See [[Offline Detection Runs]]. |
| P1 | Verify additional matcher semantics for controlled captures | M09. Verify matching of admitted selectors against pinned benign EVTX and a recorded mapping. M01 already measured parser acceptance on the synthetic probe and reports the three Chainsaw modifier limitations. See [[Test Cases]]. |
| P1 | Verify the pinned field map on the controlled benign Windows baseline | M11 with M04/M09. Record observed field availability separately from the static check delivered for VT-23. |
| P1 | Reconcile FR-EX.03 and VT-24 after the product replay removal | Team and supervisor. Record any approved formal scope change before restoring a replay workflow in the product. |
| P1 | Verify formal comparison plans and data dependencies with the team | M04/M09–M12. Preserve the recorded VT-26–VT-28 objectives and clarify the interfaces needed after ADR-011. |
| P1 | Review remaining formal solver timeouts | M02. Reproduce unresolved pairs by revision under the 15-second per-query Studio budget and record which checks time out. The default preview schema was verified after restart. See [[Test Cases]] and KI-09 in [[Known Issues]]. |
| P1 | Review remaining formal regex constructs | M02. Use the v2 eligibility census and recorded diagnostics to prioritize any further additions. See ADR-029 and [[Test Cases]]. |
| P1 | Add experiment-linked collateral results and experiment lineage | M09/M10. Separate target-only and comparison-set outcomes and connect validated manifests, baseline, candidate, reduction and repeatability runs. |
| P1 | Pilot 3B and 7B local rule drafting and select a digest | M11 with M12. Record quantized model comparisons and VT-25. |
| P2 | Freeze benchmark, run final comparisons and prepare independent reproduction package | All. Meet [[Objectives]] and publish measured outcomes. |

ADR-025 selected the lab hypervisor and transport. Open design selections include the attributed EVTX mapping, experiment schemas, model digest and resource budgets. Move completed items into [[Progress Log]] with evidence and retain inactive ideas in [[Research Notes]]. See [[Implementation Roadmap]] and [[Known Issues]].

The reference-led Light and Dark workspace is complete under ADR-021, with browser verification in [[Test Cases]].

M01 and M02 completed the initial offline milestone. M09 and M10 now have the local JSON run, two-revision comparison and evidence export. See [[Current Project State]] and [[Progress Log]].

Use [[Feature Map and Manual Test Guide]] to distinguish the current baseline module coverage from the pending experiment, evaluation and local drafting work.

The owner approved the public GitHub origin for scoped updates on 17 December. See [[Development Setup]] for publication checks and KI-11 in [[Known Issues]] for the historical report review.
