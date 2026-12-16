---
status: current
last-updated: 2026-12-16
tags:
  - sigmaassure
  - research
  - references
---

# References

The Scope §15 and SRS §7 remain the references for the original system. This note adds direct starting points for the approved extension and the documentation system.

- [Sigma rule specification](https://sigmahq.io/sigma-specification/specification/sigma-rules-specification.html) and [Sigma tag conventions](https://sigmahq.io/sigma-specification/specification/sigma-appendix-tags.html).
- For ADR-017, the rule specification distinguishes scalar null from an empty string and keeps null out of field lists. The modifier appendix defines `all` as conjunction over list values. The actual matcher still needs verification against a pinned mapping. [Special field values](https://sigmahq.io/sigma-specification/specification/sigma-rules-specification.html#special-field-values) · [Sigma modifiers](https://sigmahq.io/sigma-specification/specification/sigma-appendix-modifiers.html#generic-modifiers).
- ADR-019 uses the documented Windows punctuation variants for `windash` and the regex case flag `i` as the basis for the static profile. [Sigma string modifiers](https://sigmahq.io/sigma-specification/specification/sigma-appendix-modifiers.html#string-modifiers).
- ADR-020 admits `base64offset|contains` for encoded substrings and `fieldref` for comparisons between fields in one event. [Sigma encoding modifiers](https://sigmahq.io/sigma-specification/specification/sigma-appendix-modifiers.html#encoding) · [Sigma field reference](https://sigmahq.io/sigma-specification/specification/sigma-appendix-modifiers.html#specific-modifiers).
- [pySigma validation](https://sigmahq-pysigma.readthedocs.io/en/latest/guides/rule_validation.html) and [Chainsaw field mapping](https://github.com/WithSecureOpenSource/chainsaw#sigma-rule-matching).
- ADR-022 pins [Chainsaw v2.16.5](https://github.com/WithSecureOpenSource/chainsaw/releases/tag/v2.16.5) and uses its single-file `hunt` and `lint` results. [Pinned CLI source](https://github.com/WithSecureOpenSource/chainsaw/blob/v2.16.5/src/main.rs)
- The process-creation manifest verifies the exact SigmaHQ archive files against [the commit's Git tree](https://api.github.com/repos/SigmaHQ/sigma/git/trees/97a340da810a1dc0a0f937caf462c912a9923528?recursive=1). The [manifest build script](../../Code/scripts/build_corpus_manifest.py) checks Git blob IDs before recording source SHA-256 values.
- ADR-023 pins [z3-solver 4.15.4.0](https://pypi.org/project/z3-solver/4.15.4.0/). [Z3 string constraints](https://microsoft.github.io/z3guide/docs/theories/Strings/) and [regular languages](https://microsoft.github.io/z3guide/docs/theories/Regular%20Expressions/) describe the solver constructs used by the typed predicates.
- [Microsoft Sysmon event documentation](https://learn.microsoft.com/en-us/sysinternals/downloads/sysmon).
- The static Sysmon Event ID 1 field map uses the Process Create field list at the pinned SigmaHQ revision. [SigmaHQ process-creation guide](https://github.com/SigmaHQ/sigma/blob/97a340da810a1dc0a0f937caf462c912a9923528/documentation/logsource-guides/windows/category/process_creation.md#provider-microsoft-windows-sysmon--eventid-1).
- The offline ATT&CK index contains technique, subtechnique and tactic names and lifecycle states from Enterprise ATT&CK 20.1. The upstream JSON SHA-256 is `539a843a7b53ed9749740b2123ddae3726b1a4831841c32aca740b011b910b5`. When updating it, run `python scripts/build_attack_catalog.py <bundle> --version <release> --commit <commit> --sha256 <expected digest>` and update the license from that release with its metadata. [Pinned STIX bundle](https://github.com/mitre-attack/attack-stix-data/blob/f59b03ecf828579d5f9e93683ce25b7e2e5fd9d7/enterprise-attack/enterprise-attack-20.1.json) · [Bundled index](../../Code/backend/reference/enterprise-attack.json) · [MITRE license](../../Code/backend/reference/ATTACK-LICENSE.txt).
- [SIGMERGE research](https://www.usenix.org/conference/usenixsecurity26/presentation/cai) and [holdout evaluation of LLM-written rules](https://proceedings.mlr.press/v299/bertiger25a.html).
- [Ollama structured outputs](https://docs.ollama.com/capabilities/structured-outputs) and [chat API](https://docs.ollama.com/api/chat).
- [Qwen2.5-Coder 3B Q4_K_M](https://ollama.com/library/qwen2.5-coder:3b-instruct-q4_K_M) and [Qwen2.5-Coder 7B Q4_K_M](https://ollama.com/library/qwen2.5-coder:7b-instruct-q4_K_M).
- [Obsidian internal links](https://help.obsidian.md/links) and [properties](https://help.obsidian.md/properties).

See [[Research Notes]], [[AI Integration]] and [[Technology Stack]] for how these sources apply. Pin exact tool and standard versions before evaluation.
