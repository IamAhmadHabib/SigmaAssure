---
status: planned
last-updated: 2026-12-11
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
