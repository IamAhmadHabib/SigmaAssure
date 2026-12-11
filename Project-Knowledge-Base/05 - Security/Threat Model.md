---
status: planned
last-updated: 2026-12-11
tags:
  - sigmaassure
  - security
  - risks
---

# Threat Model

| Asset or boundary | Failure or abuse | Control and verification |
| --- | --- | --- |
| Host API / guest boundary | Unapproved request or mutable configuration | Typed allowlisted inputs, local service, pinned comparison snapshots and negative tests |
| Imported rule, telemetry and prompt | Harmful markup, parser misuse, instruction-like strings | Safe parsing, render values as text, stable prompt roles and constrained output. Exercise untrusted data and invalid results. |
| Evidence store | Altered EVTX, stale IDs or a path outside the store | Hash verification, controlled artifact resolution and immutable revision IDs |
| Replay conclusions | Invalid effect, missing telemetry or skipped rule reported as a miss | Independent gates, explicit per-input diagnostics and known negative fixtures |
| Local resource budget | VM and inference contend or unusually large requests exhaust capacity | Bounded context, jobs and timeouts. Benchmark on target hosts and schedule sequential work. |
| Research data | Sensitive fields or secrets leak into prompts, notes or exports | Use approved local data, minimize retained fields, controlled access and review |

Hashing supports integrity relative to saved records. A stronger chain of custody requires separate design and approval. See [[Risk Assessment]], [[Security Architecture]], [[Access Control]] and [[AI Integration]].
