---
status: planned
last-updated: 2026-12-11
tags:
  - sigmaassure
  - security
  - roles
---

# Access Control

| Workflow role | Responsibility |
| --- | --- |
| Detection Engineer | Import and author rules, select approved fixtures, request draft/replay and inspect evidence |
| Reviewer | Record review of a specific rule revision and confirm expected outcomes and ATT&CK tag relevance |
| Researcher / Evaluator | Inspect results, benchmark denominators, provenance and export limitations |
| Local operator | Manage the controlled lab and approved inputs within workstation or lab permissions |

These are prototype workflow roles. Enforced account separation and production multi-user access require a scope decision. The UI talks to a local backend, artifact APIs accept known identifiers, and the model cannot issue guest operations. See [[Use Cases]], [[Security Architecture]] and [[Project Scope]].
