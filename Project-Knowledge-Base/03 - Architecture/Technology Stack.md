---
status: in-progress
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
| pySigma 2.4.0 and Z3 4.15.4 | Parse/profile checks and offline finite-budget relationships over the shared process-creation string domain |
| Chainsaw 2.16.5 | Verified M01 load inventory on a pinned JSON mapping and synthetic fixture. Captured-event replay is planned under M09. |
| Windows guest and Sysmon | Capture controlled process creation events. Hypervisor, guest build and transport remain open. |
| SQLite | Evidence metadata, rule revisions and test records |
| React | Local dashboard and Studio. Editor library remains open. |
| Ollama, Qwen2.5-Coder-Instruct | Candidate Q4_K_M 3B and 7B local draft generators. Pin the chosen digest and settings after measurement. |
| Python standard library, GitHub Actions | Workspace documentation checks |

Pin validated application dependencies with the first implementation commit. Document installation and reproduction in [[Development Setup]]. Limits and selection criteria are in [[AI Integration]], [[Risk Assessment]] and [[References]].

## Verified import toolchain

This slice was built on Python 3.13.3 with [frozen Python dependencies](../../backend/requirements.txt), including FastAPI 0.167.0 and pySigma 2.4.0. React 19.3.1 and Vite 7.3.8 built on Node 22.15.0 with the committed [npm lockfile](../../frontend/package-lock.json). Lucide supplies functional icons and Inter Variable is bundled locally.

The Studio editor and comparison use CodeMirror 6 with pinned state, view, commands, YAML language and merge packages in the frontend lockfile.
