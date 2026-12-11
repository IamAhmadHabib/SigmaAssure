---
status: in-progress
last-updated: 2026-12-11
tags:
  - sigmaassure
  - architecture
  - backend
---

# Backend Architecture

Keep route handlers small. The rule service owns intake/profile checks and snapshots. The draft adapter accepts structured context and has a timeout. The replay service only evaluates supplied immutable inputs and stores raw matching evidence. The comparison service validates input equivalence before combining outcomes. The repository owns SQLite transactions and safe artifact resolution. Cross-module schemas define the boundary.

A case with positive runtime evidence can be recorded with its actual matching rule IDs. A failed load or absent evidence prevents claims that depend on proving no match. Compare duplicates at the labeled case level and present per-event evidence underneath. Use explicit outcomes rather than inferred booleans. Source directories are proposed in [[System Architecture]]. Related implementation contracts are in [[API Architecture]], [[Database Design]], [[Change Assessment]] and [[Security Architecture]].

## Implemented rule intake

The [FastAPI entry point](../../backend/main.py) handles bounded JSON requests, health and library lookups. [Validation](../../backend/validation.py) parses YAML with local structural limits, invokes pySigma for a single detection, and applies the initial Windows process-creation subset. The [SQLite store](../../backend/store.py) saves immutable results and calculates library counts independently of search filters. The FastAPI app also serves a built Vite bundle on the same loopback origin.

## Implemented Studio writes

Authoring and editing use the same validation pipeline as import. A save reruns YAML and Sigma checks and records the profile verdict on the resulting immutable revision. Import retains diagnostic records for invalid material. The store protects the current base with a SQLite write transaction and returns an explicit conflict for stale changes. See [[API Architecture]] and [[Database Design]].

## Implemented fixture replay

[Fixture replay](../../backend/replay.py) loads a fixed local case set and a bundled or stored rule revision. It rechecks eligibility, interprets the parsed pySigma Boolean tree on named recorded string fields and returns per-case observations. Comparisons support literal strings with optional boundary wildcards and a limit of 32 evaluated checks per case. Unsupported expressions, absent fields and preparation errors leave the case inconclusive. Dataset and bundled source hashes use UTF-8 text with LF line endings. Stored revisions keep their original UTF-8 fingerprints. The evaluator only reads fixture data and returns results in the response. See [[API Architecture]], [[Rule Engineering Studio]] and [[Test Cases]].
