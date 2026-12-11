---
status: current
last-updated: 2026-12-11
tags:
  - sigmaassure
  - requirements
  - quality
---

# Non-Functional Requirements

SRS §5 defines reliability, usability, performance, security, isolation, reproducibility and integrity. Preserve one live worker, finite budgets, explicit errors, immutable evidence references and no inferred match outcome when prerequisites fail.

| ID | Focus | Requirement | Verification |
| --- | --- | --- | --- |
| EXT-Q01 | Traceability | Save revision hashes, labeled case-set versions, evidence links and evaluation input fingerprints. LLM drafts also retain model tag/digest, prompt template version and example IDs. | Resolve a saved result to exact inputs, then edit the rule and confirm the earlier result still refers to the original revision. |
| EXT-Q02 | Local operation and bounded resources | Keep drafting local and optional. Run one inference at a time with a bounded context, output and timeout. Avoid concurrent model and live VM workloads on the constrained host. Record measured latency and peak memory before selecting a model. | Verify manual authoring with the model service unavailable. Benchmark candidate models using agreed resource budgets. |
| EXT-Q03 | Isolation of model output | Treat model text, imported rules and event strings as input data. Validate the structured response and supported profile in application code. The adapter produces draft data and has no guest execution or deployment interface. | Reject an invalid field and malformed response. Confirm the Studio requires explicit human review and recorded tests for a validated revision. |
| EXT-Q04 | Interpretability and comparability | Show observed findings, analysis limits and excluded or unresolved items explicitly. Record the single varied input for each comparison and the labeled-case denominators. | Inject an unloaded rule or a second changed input and confirm the report exposes the unresolved status. |

Record operating conditions and measured time and memory before setting numerical acceptance budgets. Keep labels readable as text and retain determinate and unresolved counts. See [[Testing Strategy]], [[Security Architecture]] and [[Technology Stack]].

The instructor fixture replay exposes source and case-set fingerprints for EXT-Q01 and reports explicit case verdicts and missing-field reasons for EXT-Q04. The Studio checks that both runs used the same labeled inputs and evaluator before displaying a revision comparison. Persisted evidence and controlled matcher verification remain open. See [[Rule Engineering Studio]] and [[Test Cases]].
