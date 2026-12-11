---
status: planned
last-updated: 2026-12-12
tags:
  - sigmaassure
  - security
---

# Security Architecture

Run the host UI, API and model on loopback in the developer-controlled environment. The host API validates inputs and restricts guest jobs to approved manifests. The model adapter has no execution interface. Treat rule YAML, event strings and model output as untrusted data and use safe YAML parsing, typed outputs and bounded reads. Record identifiers and hashes for evidence. Restrict the artifact store to declared roots and avoid storing credentials or unrelated user telemetry.

The guest boundary and verified reset are required for lab observations. Write logs before reset and keep independent outcome checks separate from matching. Document process logs, machine configuration and access procedures with approved redaction. See [[Threat Model]], [[Access Control]], [[Non-Functional Requirements]] and [[Testing Strategy]].

M01 verifies pinned-source bytes against a checked-in manifest. Matcher requests accept saved revision UUIDs, verify the local executable hash and pass a fixed argument list to Chainsaw. Each invocation stages that revision and bundled synthetic JSON inputs in a private temporary directory. Bound concurrent local processes and their time. Imported paths remain metadata and event strings remain data. See [[API Architecture]] and ADR-022 in [[Architecture Decision Records]].

[[Offline Detection Runs]] uses the same fixed invocation with a bounded uploaded file and a hash-verified mapping. The API accepts file bytes and a display name. It supplies its own temporary paths and command arguments. Raw uploads remain in the local SQLite workspace and backups. Evidence exports contain the stored event identifiers and input fingerprints, and carry no-store headers. Keep real telemetry and downloads outside the shared repository.
