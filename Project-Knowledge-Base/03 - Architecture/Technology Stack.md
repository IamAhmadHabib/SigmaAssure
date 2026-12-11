---
status: planned
last-updated: 2026-12-11
tags:
  - sigmaassure
  - architecture
  - dependencies
---

# Technology Stack

| Technology | Planned use |
| --- | --- |
| Python 3.11+, FastAPI, Pydantic | Host orchestration, request validation, structured LLM response |
| pySigma and Z3 | Parse/profile checks and finite-budget formal relationships |
| Chainsaw | Rule replay on pinned Windows event log inputs and mappings |
| Windows guest and Sysmon | Capture controlled process creation events. Hypervisor, guest build and transport remain open. |
| SQLite | Evidence metadata, rule revisions and test records |
| React | Local dashboard and Studio. Editor library remains open. |
| Ollama, Qwen2.5-Coder-Instruct | Candidate Q4_K_M 3B and 7B local draft generators. Pin the chosen digest and settings after measurement. |
| Python standard library, GitHub Actions | Workspace documentation checks |

Pin validated application dependencies with the first implementation commit. Document installation and reproduction in [[Development Setup]]. Limits and selection criteria are in [[AI Integration]], [[Risk Assessment]] and [[References]].
