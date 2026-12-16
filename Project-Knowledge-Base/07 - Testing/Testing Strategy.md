---
status: planned
last-updated: 2026-12-16
tags:
  - sigmaassure
  - testing
  - evaluation
---

# Testing Strategy

Use unit checks for Sigma profile handling, ruleset comparison semantics, the revision store and schema parsing. Exercise the full local path with labeled positive and negative event fixtures. Run the baseline live proof in a clean guest using approved activity and constrained single-worker execution. Verify guest identity, independent effect evidence, attributed logs and loaded-rule results before interpreting an experiment.

| Stream | Baseline or control | Metrics |
| --- | --- | --- |
| Formal relationships | Independent finite-domain evaluator and recorded backend fixtures | Fixture agreement, unresolved count, query time |
| Live assurance | Frozen SigmaHQ pair ledger with exclusions, limits and reruns | Eligible pairs, per-outcome counts, elapsed time, repeatability |
| Rule and library behavior | Same recordings, pinned evaluation environment and expectations frozen before replay | Intended case hits, unexpected matches, coverage gain/loss, overlap, unresolved counts |
| Mapping and configuration change | Identical EVTX across mapping comparison. Attributable paired captures across Sysmon comparison. | Observed raw/mapped field availability, changes in verified match outcomes |
| Local model | Prompt-only and few-shot conditions using the same briefs and held-out cases | Parse/load rates, intended hits, unwanted alerts, latency and peak memory |

Keep labels and metrics reconciled with saved records. List artifact hash, parameters, host/guest configuration and tool versions. [[Test Cases]] owns traceability. [[Progress Log]] and [[Current Project State]] own observed results. [[Research Notes]] explains the experimental controls.

## SDS evaluation protocol

SDS 1.2 retains the evaluation design from 1.1. It addresses the review in §1.13 and defines the paired control in §3.9. Section 5.1 records the automated run. Section 5.2.2 checks direct matcher agreement on a fixed event file. T11 in [[Test Cases]] links the reproducible reference record. Section 5.2.3 distinguishes observed business rule checks from planned acceptance conditions. Sections 5.3–5.5 give the metric definitions, assessment and traceability matrix. The separate M12 comparison below holds a target revision fixed and requires independently verified live observations. The [SDS planning draft](<../../Resources/Planning/SigmaAssure SDS - Readiness and Report Plan.docx>) records the earlier design review.

- **Comparison.** UC-06 and BR-08 determine eligibility. Record plain Chainsaw on the unchanged approved procedure as the reference. Fix the rule revision, comparison set, mapping, matcher, environment and evidence checks for both conditions. Report original target hits before eligibility filtering. Measure accepted findings per evaluated eligible pair, added executions and time, and other rules firing on runs with complete comparison evidence. Count a shared initial run once. Repeated unchanged controls under the same cap can reveal variability. No live comparison outcome is available yet.
- **Automation.** Map each applicable verification ID to the automated check, versioned input, expected result, observed result and run record. Keep offline matcher comparisons, synthetic upload tests, owner-reported guest runs and full live acceptance separate. Proposed M12 tests must check duplicate pair counting, exclusion reasons, unresolved outcomes and denominators. See [[Test Cases]] and KI-09 in [[Known Issues]].
