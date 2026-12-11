---
status: current
last-updated: 2026-12-11
tags:
  - sigmaassure
  - planning
  - risks
---

# Risk Assessment

| Risk | Impact | Mitigation and trigger |
| --- | --- | --- |
| R1 VM and inference compete for memory or disk | Unreliable baseline and slow drafting | Measure available disk, VM reset overhead and peak inference memory during the pilot. Keep one live worker and separate inference on constrained hardware. Use a team-controlled lab host if required. |
| R2 Rule cannot load or captured fields are missing | Misleading change or no-hit reports | Record raw and mapped availability plus load and match completion. Use negative fixtures and show unresolved outcomes. |
| R3 LLM hallucinates selectors or conditions | Invalid and excessively broad rules | Limit input profile, validate typed outputs, use held-out cases and analyst review. |
| R4 Positive and negative test examples leak into prompt training context | Misleading evaluation | Freeze label and data split before drafting. Record prompt example references and test cases independently. |
| R5 Sysmon paired inputs differ in more than configuration | Unreliable attribution | Pin other inputs, use approved repeatable benign reference activity and mark incomparability explicitly. |
| R6 Extension expands beyond team capacity | Delivery delay | Reuse host components and saved replay. Limit supported rule profile and use a read-only condition view. Replan around evidence gates. |
| R7 Team and institutional scope records diverge | Submission ambiguity | Confirm amendments and module allocation and keep the archived baseline and approval history. |

Link new issues to evidence and an owner in [[Known Issues]]. Track timing through [[Implementation Roadmap]] and technical controls through [[Threat Model]], [[Testing Strategy]] and [[AI Integration]].
