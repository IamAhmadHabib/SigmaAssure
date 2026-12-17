---
status: in-progress
last-updated: 2026-12-17
tags:
  - sigmaassure
  - architecture
  - backend
---

# Backend Architecture

## M09 and M10 offline detection runs

[Detection execution](../../Code/backend/detection_runs.py) validates the upload, joins each hit back to the exact file, and computes pair differences. It reuses the shared [Chainsaw runner](../../Code/backend/matcher.py) with a verified mapping, fixed arguments, a two-second slot wait, an eight-second limit per hunt and a three-second limit per lint. After a supported modifier diagnostic, the runner makes one retry in the same slot. [Detection storage](../../Code/backend/detection_store.py) registers inputs before execution and commits the terminal results together. See [[Offline Detection Runs]], [[API Architecture]] and [[Database Design]].

## M02 formal comparison

The solver supports a shared deadline or a fresh budget for each query. Under a per-query budget, an unresolved individual check leaves the relationship unresolved and the solver still records results from the three region queries. A conclusive empty-rule result can finish the comparison early. See ADR-028 in [[Architecture Decision Records]].

[Predicate translation](../../Code/backend/formal_ir.py) consumes pySigma's postprocessed condition, giving named selectors, list quantifiers, wildcard values and Boolean groups shared parsing semantics. [Z3 encoding](../../Code/backend/formal_solver.py) uses separate contexts for each comparison. Each declared optional field has a presence bit and a bounded string. The API persists each completed comparison with exact revision identifiers, source hashes, the profile, the solver version and the query budget. See [[API Architecture]] and [[Database Design]].

The independent evaluator records the decisive field checks for a verified example. A successful OR records one satisfied branch, and a failed AND records one failed branch. A successful AND and a failed OR retain the checks needed from every branch. Leaf outcomes keep their own truth values under NOT. This explains one example's match result. An empty region is still reported from solver unsatisfiability, without a condition-level proof trace.

The v2 formal domain translates a bounded [Sigma regex subset](../../Code/backend/formal_regex.py) to Z3 regular languages and checks returned models independently with pySigma's RE2 policy. It supports literals, dot, explicit character classes and ranges, ASCII character categories, grouping, alternatives, repetition, outer anchors and case-sensitivity flags. Regex uses search semantics over a present field. The solver preserves case on regex fields and keeps Sigma strings and field references ASCII case-insensitive. Word boundaries, internal anchors and out-of-domain syntax remain explicit unsupported outcomes. See ADR-029 in [[Architecture Decision Records]].

Keep route handlers small. The rule service owns intake/profile checks and snapshots. The draft adapter accepts structured context and has a timeout. The formal evidence service design uses supplied immutable inputs and retained matching evidence. The comparison service validates input equivalence before combining outcomes. The repository owns SQLite transactions and safe artifact resolution. Cross-module schemas define the boundary.

A case with positive runtime evidence can be recorded with its actual matching rule IDs. A failed load or absent evidence prevents claims that depend on proving no match. Compare duplicates at the labeled case level and present per-event evidence underneath. Use explicit outcomes rather than inferred booleans. Source directories are proposed in [[System Architecture]]. Related implementation contracts are in [[API Architecture]], [[Database Design]], [[Change Assessment]] and [[Security Architecture]].

## Implemented rule intake

The [FastAPI entry point](../../Code/backend/main.py) handles bounded JSON requests, health and library lookups. [Validation](../../Code/backend/validation.py) parses YAML with local structural limits, invokes pySigma for a single detection, and applies the initial Windows process-creation subset. The [SQLite store](../../Code/backend/store.py) saves immutable results and calculates library counts independently of search filters. The FastAPI app also serves a built Vite bundle on the same loopback origin.

[Corpus intake](../../Code/backend/corpus.py) applies the same YAML, pySigma and profile checks to each uploaded source. It handles individual failures with structured diagnostics and extracts the reported Sigma ID, status, log source and tags from parsed YAML when available. Rules and folder provenance are committed together in bounded batches. The backend receives text and folder-relative labels, so opening the local directory occurs in the browser. See [[Database Design]] and [[API Architecture]].

The v4 profile adds the exact `base64offset|contains` and `fieldref` chains. The pinned pySigma parser checks modifier syntax and types, including rejecting wildcard input for those two modifiers, before profile screening. The existing `contains|all`, scalar `null`, windash and regex support carries forward. Conditions preserve the source selector key and value. The profile version identifies static intake checks. Formal IR and matcher execution require independent verification. See [[Functional Requirements]] and [[Test Cases]].

## Implemented Studio writes

Authoring and editing use the same validation pipeline as import. A save reruns YAML and Sigma checks and records the profile verdict on the resulting immutable revision. Import retains diagnostic records for invalid material. The store protects the current base with a SQLite write transaction and returns an explicit conflict for stale changes. See [[API Architecture]] and [[Database Design]].

## Implemented rule organization and condition view

[Rule storage](../../Code/backend/store.py) filters and sorts latest revisions before pagination and keeps UTC activity counts based on the stable rule creation time. Stars are independent of the saved YAML and update idempotently. A duplicate receives its own local rule identity and Sigma ID, and stores the immutable parent revision reference in the same transaction as revision 1.

[Rule source helpers](../../Code/backend/rule_source.py) use the bounded YAML reader and pySigma's named condition tree to produce a read-only view of supported Boolean structure, quantifier expansion and selector fields. Unsupported inputs get an explicit unavailable reason. The product's synthetic replay service was retired as recorded in ADR-011. See [[API Architecture]], [[Database Design]] and [[Test Cases]].

## Implemented field and ATT&CK review

[Rule review](../../Code/backend/rule_review.py) shares the bounded parser and structural validation. It uses the declared selector fields without copying their values into the review. The local mapping resolves the supported Sysmon Process Create event fields, suggests canonical casing and reports missing paths. ATT&CK checks use a compact offline Enterprise catalog with active and historical technique states. Preview and saved-revision review read source on demand and need no new schema or external call. See ADR-014 in [[Architecture Decision Records]] and the pinned sources in [[References]].

The store checks all selected base revisions, records deletion and clears their stars in one SQLite write transaction. Active list queries filter deleted rules before sorting and paging. Revision reads resolve retained history. Editing and creating a duplicate require an active source. See ADR-015 and [[Database Design]].

Whole-library deletion validates a preview fingerprint over active rule IDs and their latest revision IDs before the same soft-deletion operation. The server can clear the full set without shipping every ID to the client. A stale fingerprint aborts the write. See ADR-018 in [[Architecture Decision Records]].

## Lab evidence intake

[The lab reader and store](../../Code/backend/lab_runs.py) validate marker reports, including Windows PowerShell UTF-8 BOMs. Duplicate keys, wrong phase identities, invalid windows and discrepancies between EVTX and the reported file identity stop intake. A recorded failure or suspect reset remains reviewable with explicit issues. Keep the original status separate from import checks. [The router](../../Code/backend/main.py) bounds the multipart stream and file count. See [[API Architecture]] and [[Windows Lab Controller]].
