---
status: current
last-updated: 2026-12-11
tags:
  - sigmaassure
  - development
  - standards
---

# Coding Standards

Use typed Python request/result contracts, clear names and explicit failure reasons. Keep validators and result derivation independent from UI formatting. Keep React state aligned to backend revision IDs and typed statuses. Validate malformed data at the boundary and preserve existing valid behaviors. Update persisted schema through versioned migrations once introduced.

Pin dependency changes and record evidence formats and versioning with the relevant component. Test results as observable behavior. Place positive and negative fixtures through normal entry points. Keep timestamps in a recorded time basis and treat evidence and labels as immutable snapshots. See [[Backend Architecture]], [[Frontend Architecture]], [[Documentation Governance]] and [[Testing Strategy]].
