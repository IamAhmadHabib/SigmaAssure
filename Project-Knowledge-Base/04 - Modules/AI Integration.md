---
status: planned
last-updated: 2026-12-11
tags:
  - sigmaassure
  - modules
  - llm
---

# AI Integration

Run the Ollama service on loopback and call it from FastAPI. Use a reviewed few-shot example set and the declared Windows process_creation profile. Example records pair intent and reviewed YAML and carry a source ID and supported fields. Select two or three by field/logsource or curated mapping and keep benchmark holdouts outside the prompt set.

1. Collect a brief, known required fields/modifiers, and references to selected normalized process event fields. Exclude incidental content from the prompt.
2. Ask for a schema-constrained response containing candidate selections and condition, evidence rationale, or missing-input reasons.
3. Validate response shape, size, supported fields and values in application code. Render YAML and route the draft to [[Rule Engineering Studio]].
4. Store model tag/digest, prompt version, example IDs and output provenance. Record timing and peak memory in the pilot. Review and test the resulting rule using the existing replay pipeline.

Pilot qwen2.5-coder:3b-instruct-q4_K_M (1.9 GB download) on an 8 GB host or the constrained 16 GB workstation. Compare qwen2.5-coder:7b-instruct-q4_K_M (4.7 GB download) where headroom permits. Start with a 2,048-token context, temperature 0, one request at a time and a bounded output and timeout. Calibrate prompt size, limits and actual memory on hardware. Unload promptly on the constrained host and run VM work separately. The local 16 GB workstation previously reported 15.8 GiB usable, while the proposal hardware estimate was 8 GB. No inference measurement has been recorded.

Test no-example vs few-shot and 3B vs 7B on the same blinded, labeled holdouts. Measure parse/load success, intended detections, routine alerts, drafting latency and memory. Fine-tuning is a future decision informed by measured failures. See [[Testing Strategy]], [[Threat Model]], [[References]] and [[Architecture Decision Records]].
