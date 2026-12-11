---
status: current
last-updated: 2026-12-11
tags:
  - sigmaassure
  - research
  - evaluation
---

# Research Notes

## Planned research questions

- How often do independent behavior, logging and matcher checks prevent classifying an invalid or unresolved case as a detection miss?
- How much observed coverage does a new local rule add, and what routine cases begin alerting?
- For the same briefs, does curated context improve measured detection behavior over prompt-only drafting?
- Which observed detection changes coincide with a controlled mapping or Sysmon configuration change?

Use fixed case labels, identical replay inputs where applicable and a distinct holdout for LLM scoring. Keep corpus provenance and denominator definitions. A test result applies to its pinned inputs. Formal relations apply to the model domain and only use loaded backend comparisons as an empirical check.

The original scope discusses SPECTRA, AMIDES, RuleGenie, Crossfire and MITRE detection coverage. Tie generative work to SIGMERGE and holdout-based evaluation papers. Cite comparable claims with their recorded evaluation conditions. Future ideas include native additional log sources, richer visual editing and data-driven fine-tuning if baseline measurements justify it. See [[References]], [[Testing Strategy]] and [[Project Scope]].
