---
status: in-progress
last-updated: 2026-12-16
tags:
  - sigmaassure
  - architecture
---

# System Architecture

## Components and boundaries

| Layer | Responsibility | Interfaces |
| --- | --- | --- |
| React on loopback | Corpus, experiments, evidence, Studio and assessments | Typed local API. Display workflow, comparison evidence and explicit unresolved states. |
| FastAPI host | Rule intake, formal profile, local draft adapter, replay orchestration, comparison and report services | pySigma and Z3 for admitted constructs. Chainsaw consumes pinned EVTX and rule inputs. Ollama receives a bounded prompt. |
| SQLite and artifact directory | Immutable revisions and runs, snapshots, labels and artifact references | Preserve hashes and lineage. Resolve original event evidence on demand. |
| Controlled Windows guest | Approved effects and attributed Sysmon telemetry | M03 reset and runner, M04 collection, M05 independent checks. VMware `vmrun` guest operations from the host, under ADR-025. See [[Windows Lab Controller]]. |

Manual edit or local draft → parse/profile check → immutable revision → evidence replay → review. An LLM draft enters through rule intake. The model receives no live worker, tool or deployment interface. Library and mapping comparisons reuse recorded EVTX. Sysmon comparisons pair separate, attributable recordings of the same benign reference activity. Existing benchmark consumers use the original evidence contract.

## Implementation layout

Use [Code](../../Code/README.md) as the application working directory. [[Development Setup]] records both Windows launch options. The database and matcher remain in the repository-level `data/` directory.

- Backend package and schema/migrations under **Code/backend/**.
- React application and API client under **Code/frontend/**.
- Curated rule examples and labeled test fixtures under **Code/fixtures/**. Record provenance and avoid committing bulky or sensitive EVTX artifacts.
- Documentation validator under **Code/scripts/** and GitHub workflow under **.github/workflows/**.

See [[Backend Architecture]], [[Frontend Architecture]], [[Database Design]], [[API Architecture]], [[Module Overview]] and [[Security Architecture]].

## Entry points

Application code is in [backend](../../Code/backend/main.py) and [frontend](../../Code/frontend/src/main.tsx). The first benign example lives in [fixtures/rules](../../Code/fixtures/rules/lab-inventory-downloads.yml). The SQLite migration and store are linked from [[Database Design]]. The packaged build runs on a single loopback origin. See [[Development Setup]] for commands.

## M03 evidence boundary

A separate lab operator runs the fixed marker check on VMware. The React **Lab runs** workspace accepts two operator-selected files through the local API. SQLite retains the exact report and optional EVTX with a typed summary. The FastAPI process has no command or guest-control route. [[Windows Lab Controller]] owns this contract. [[Offline Detection Runs]] continues to accept the separate JSON input until M04 and M09 verify attribution.
