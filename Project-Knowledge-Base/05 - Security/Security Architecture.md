---
status: planned
last-updated: 2026-12-11
tags:
  - sigmaassure
  - security
---

# Security Architecture

Run the host UI, API and model on loopback in the developer-controlled environment. The host API validates inputs and restricts guest jobs to approved manifests. The model adapter has no execution interface. Treat rule YAML, event strings and model output as untrusted data and use safe YAML parsing, typed outputs and bounded reads. Record identifiers and hashes for evidence. Restrict the artifact store to declared roots and avoid storing credentials or unrelated user telemetry.

The guest boundary and verified reset are required for lab observations. Write logs before reset and keep independent outcome checks separate from matching. Document process logs, machine configuration and access procedures with approved redaction. See [[Threat Model]], [[Access Control]], [[Non-Functional Requirements]] and [[Testing Strategy]].
