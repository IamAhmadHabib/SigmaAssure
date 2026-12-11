---
status: planned
last-updated: 2026-12-11
tags:
  - sigmaassure
  - architecture
  - backend
---

# Backend Architecture

Keep route handlers small. The rule service owns intake/profile checks and snapshots. The draft adapter accepts structured context and has a timeout. The replay service only evaluates supplied immutable inputs and stores raw matching evidence. The comparison service validates input equivalence before combining outcomes. The repository owns SQLite transactions and safe artifact resolution. Cross-module schemas define the boundary.

A case with positive runtime evidence can be recorded with its actual matching rule IDs. A failed load or absent evidence prevents claims that depend on proving no match. Compare duplicates at the labeled case level and present per-event evidence underneath. Use explicit outcomes rather than inferred booleans. Source directories are proposed in [[System Architecture]]. Related implementation contracts are in [[API Architecture]], [[Database Design]], [[Change Assessment]] and [[Security Architecture]].
