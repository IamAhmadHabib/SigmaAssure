---
status: current
last-updated: 2026-12-17
tags:
  - sigmaassure
  - decisions
  - architecture
---

# Architecture Decision Records

## ADR-001 Project extension and boundaries

**2026-12-11 · Team-approved.** Include the Sigma Rule Engineering Studio, rule library impact, and telemetry/mapping change analysis. Keep 12 existing modules. Shared replay and evidence interfaces make the extension feasible. Preserve the original benchmark and externally documented scope status. Review after supervisor/committee feedback. See [[Project Scope]] and [[Module Overview]].

## ADR-002 Model integration

**2026-12-11 · Team-approved direction.** Use an optional local inference adapter and reviewed examples in the prompt. Require typed output and independent evidence-based checks. Quantized 3B and 7B Qwen models are candidates. Select a digest and resource limits after the CPU pilot. Revisit training if held-out evidence shows a persistent, measurable problem. See [[AI Integration]].

## ADR-003 Evidence and comparison identities

**2026-12-11 · Team-approved direction.** Store immutable revisions, frozen labeled test sets and pinned replay inputs so comparisons can identify the changed variable and retain review lineage. Storing model and replay provenance also supports reproducibility. Physical schemas and routes remain proposed. See [[Database Design]] and [[Change Assessment]].

## ADR-004 Module responsibility reconciliation

**2026-12-11 · Working assumption.** Adopt the newer SRS allocation where Scope v1.0 disagreed. M03 and M08 go to Zurriat, M11 to Ahmad and M12 to Junaid. Each member still owns four modules. Confirm with the supervisor and team before workload commitments. See [[Module Overview]] and [[Meeting Notes]].

## ADR-005 Persistent project knowledge

**2026-12-11 · Adopted for documentation.** Use Markdown files with YAML properties and unique Obsidian note names. Root AGENTS.md defines maintenance across agents. Keep a local validator and use CI for pull requests and pushes once the repository is connected. Revise governance only with a recorded reason and a corresponding changelog entry. See [[Documentation Governance]] and [[Decision Index]].

## Recording a change

Assign a new stable ADR identifier. Record date, status, context, the decision, decision maker or approval source, consequences, evidence and revisit criteria. If superseding a previous decision, keep the original text and link the new entry from both records.

## ADR-006 Local rule intake and snapshot identity

**2026-12-11 · Implemented.** SQLite stores immutable file imports before introducing first-class rule revision entities. An exact filename and source hash retries the same record. Diagnostics preserve three different checks without using matcher language for syntax/profile results. pySigma 2.4.0 and a small local Windows profile implement the first check path. Revisit schema and profile breadth with the Studio revision model and Chainsaw mapping work. See [[Database Design]] and [[Test Cases]].

## ADR-007 SigmaAssure visual language

**2026-12-11 · Implemented.** Use the GitHub-hosted Attio design study for restrained type, surfaces and controls. Define SigmaAssure's indigo/slate palette and workspace layout in the [local design specification](../../.stitch/DESIGN.md). Use design tokens, a contextual inspector, responsive panels and local fonts so later project areas build from accessible, tested defaults. See [[Frontend Architecture]].

ADR-009 updates the navigation, summary and table layout using this visual foundation. ADR-010 replaces the color palette and navigation and retains the local typography and authoring patterns.

## ADR-008 Linear Studio revisions and save validation

**2026-12-11 · Implemented.** A stable local UUID refers to one rule. Saving appends an immutable numbered revision. The original filename/hash deduplicates imports independently of later edits. A save supplies its base UUID, rechecks YAML and Sigma, and commits against the current revision under a write lock. Profile exclusion remains visible on any Sigma-valid draft. Studio preview applies to the exact filename and source and does not persist. CodeMirror supplies YAML highlighting and a local read-only diff. See [[Database Design]], [[API Architecture]] and [[Frontend Architecture]].

## ADR-009 Library charts and instructor fixture replay

**2026-12-11 · Implemented at the user's request for the instructor demo.** Apply Linear's compact navigation and control hierarchy to the original visual language from ADR-007. Drive the dashboard charts from library records and preserve the existing table and editor flows. Use Panther's progression from configured inputs to run summary and evidence inspection. Replay both bundled revisions or a chosen saved revision against a fixed synthetic case set, with versioned evaluator identity, input fingerprints and per-case verdicts. Keep fixture reports read-only. Revisit the execution and persistence contract when the pinned Chainsaw and controlled guest pipeline is ready. See [[Frontend Architecture]], [[Rule Engineering Studio]] and [[Test Cases]].

ADR-010 updated the layout and startup behavior. ADR-011 retired the synthetic replay workflow.

## ADR-010 Minimal analysis workspace and live replay capability

**2026-12-11 · Implemented at the user's request.** The user asked for a more minimal, graph-driven interface and showed a replay 404 at the preview URL. Use one workspace header, date-range and validation coverage charts in the Library, and replay outcome bars beside the source in Studio. Read the running server's advertised replay capability before requesting fixture endpoints. An older process can continue serving saved YAML and editing while the browser reports replay as unavailable. Keep the current replay inputs and evidence semantics. See [[Frontend Architecture]], [[API Architecture]], [[Known Issues]] and [[Test Cases]].

ADR-011 replaces the previous workspace palette and retires the replay capability recorded in ADR-009 and ADR-010. The activity chart remains a library data view.

## ADR-011 Graphite workspace and rule review

**2026-12-11 · User-directed product change.** Adopt graphite surfaces and restrained red accents using the compact hierarchy in [Linear’s design refresh](https://linear.app/now/behind-the-latest-design-refresh). Replace the prototype replay experience with an authoring and review Studio. Retire the synthetic demo routes and evaluator. Keep library analytics on Overview and keep the editing surface focused on the selected rule.

Store stars on rule records and pin each copied rule to its exact source revision. Keep filter presets in the current browser. Show supported Boolean structure from the saved Sigma source using the existing pySigma dependency. The YAML editor uses the already resolved Lezer highlighter for the shared palette. ADR-011 supersedes the visual and fixture-replay decisions in ADR-009 and ADR-010. Formal FR-EX.03 and VT-24 remain in the approved documents pending team and supervisor review. See [[Frontend Architecture]], [[Database Design]], [[Rule Engineering Studio]] and [[Pending Tasks]].

ADR-024 adds a separate workspace for pinned matcher runs using a user-supplied event artifact.

## ADR-012 Neutral navigation and two slate-blue themes

**2026-12-11 · Implemented at the user's request.** Replace the decorative red stripe in active navigation with a neutral fill and stronger text. Use muted slate blue for the product accent, focus, charts and YAML additions. Use muted red for errors and YAML removals. Offer light and dark themes in the header. Keep dark as the default and store the chosen theme in the current browser. This decision updates the visual portion of ADR-011. See the [design specification](../../.stitch/DESIGN.md), [[Frontend Architecture]] and [[Test Cases]].

ADR-013 updates the initial theme and palette.

## ADR-013 Light default and cobalt palette

**2026-12-11 · Implemented at the user's request.** Start in Light when the browser has no valid saved preference. Persist an explicit Light or Dark choice in the current browser and apply it before rendering the app. Use cobalt for primary actions and chart highlights in both themes. The original Dark palette used #090909 in the sidebar and #111114 in the dashboard. ADR-021 records the later palette revision. See [[Frontend Architecture]] and [[Test Cases]].

## ADR-014 Offline field and ATT&CK review

**2026-12-11 · Implemented.** Apply versioned reference data to exact YAML source in draft preview and saved revision review. The first mapping checks declared Sigma fields against Sysmon Process Create only. The ATT&CK index includes names, tag types and lifecycle status from the pinned Enterprise release. Keep both reports advisory so upstream imports, custom fields and historical tags can be preserved. Recompute a report against the shipped references without altering the saved rule or its initial validation snapshot. Revisit the mapping boundary when the team has attributable guest capture data. See [[References]], [[API Architecture]] and [[Rule Engineering Studio]].

## ADR-015 Library deletion with retained provenance

**2026-12-11 · Implemented at the user's request.** Show deletion in the Library selection toolbar beside Export. Confirm the selected rules and verify their current revision UUIDs before deleting the selection in one transaction. Exclude deleted rules from active lists and counts, clear their stars, and keep revision links read-only so existing derived rules still resolve their source. Reimporting the exact original file restores the same imported rule and history. Color active stars yellow in both themes. See [[Database Design]], [[API Architecture]] and [[Feature Map and Manual Test Guide]].

## ADR-016 Local SigmaHQ folder intake

**2026-12-11 · Implemented.** Let the user select the local directory in the browser. Send only relative labels and YAML in bounded batches, validate each file with the shared profile and commit each batch independently. This gives a responsive local workflow, makes retries safe and keeps the server off the user's directory tree. Reuse original filename and byte hash for rule identity so reimports reconcile with single-file imports and preserve history. Record distinct folder paths and caller-reported commits on the original revision. Save readable failures for review and report unreadable files as skipped. Download the transient report to retain aggregate results. A future reproducibility workflow must establish the checkout identity and matcher load evidence independently. See [[Database Design]], [[Frontend Architecture]] and [[Functional Requirements]].

## ADR-017 Versioned M01 profile assessments

**2026-12-11 · Implemented at the user's request.** Version the expanded static profile as `windows-process-creation-v2`. Admit `contains|all` for a list of at least two strings and a scalar `null` on a field without modifiers. Preserve source and validation at save for replayable review. Store the current assessment separately and use it in Library counts and Studio. This extends the original snapshot approach in ADR-006. It records static eligibility under FR-01.3. Formal and runtime semantics remain pending. See [[Database Design]], [[Test Cases]] and [[References]].

## ADR-018 Whole-library selection and confirmed deletion

**2026-12-11 · Implemented at the user's request.** Extend ADR-015 so users can select the entire unfiltered active Library after checking a page. Use the existing toolbar action and confirmation. Submit a fingerprint of the previewed active rule and latest revision IDs, and reject stale confirmations under the write transaction. Preserve source and lineage through the existing soft-deletion model. See [[Frontend Architecture]], [[API Architecture]] and [[Test Cases]].

## ADR-019 Extend M01 eligibility to windash and regex

**2026-12-11 · Implemented at the user's request.** Set the active static profile to `windows-process-creation-v3` and add the exact chains `contains|windash`, `re` and `re|i`. Keep pinned pySigma as the syntax and modifier validator. The versioned assessments from ADR-017 let stored revisions receive v3 feedback with their provenance and validation at save intact. `base64offset|contains` and `fieldref` remain outside this profile. Event matching and formal interpretation of the new chains require verification under M02 and M09. See [[Test Cases]], [[Functional Requirements]] and [[References]].

## ADR-020 Extend M01 eligibility to Base64 substrings and field references

**2026-12-11 · Implemented at the user's request.** Set the active static profile to `windows-process-creation-v4` and admit the exact `base64offset|contains` and `fieldref` chains. Use pySigma to validate modifier inputs and retain the source expression in Conditions. Reuse versioned assessment rows from ADR-017 so earlier evidence and source identities stay available. M02 and M09 still require results for controlled event inputs and a pinned mapping. See [[Test Cases]], [[Functional Requirements]] and [[References]].

## ADR-021 Reference-led workspace and revision metadata

**2026-12-11 · Implemented at the user's request.** Build the Light baseline from the team references before tuning the Dark palette. Use saved rule counts and creation dates for Overview. Read normalized platform, Sigma status and ATT&CK tags from a derived record keyed by exact revision UUID, with the active Library projecting latest revisions. Backfill at schema 7 startup and write the derived row in the revision transaction. This provides facets without reparsing archived YAML for each page and preserves the original source and evidence.

The team chose a dedicated YAML pane beside Properties, a Windows logo for Windows rules, and separate tabs for Validation and Conditions. Start in Light and persist the selected theme as established in ADR-013. The final layout, migrations and verification are recorded in [[Frontend Architecture]], [[Database Design]] and [[Test Cases]].

## ADR-022 Pinned corpus proof and Chainsaw load inventory

**2026-12-11 · Implemented at the user's request.** Trust the checked-in manifest of the SigmaHQ Windows process-creation subtree. Build it by comparing the official archive bytes to GitHub's blob IDs for the selected commit. Compare the entire selection before sending rule content for import, then check server-computed hashes per accepted file. Preserve original reported provenance and add proof keyed to the existing provenance record. This extends ADR-016.

Run one exact saved revision per pinned Chainsaw invocation against two benign Sysmon-shaped JSON records. Verify the release executable digest. Store outcomes by revision and probe fingerprint. Loaded means Chainsaw accepted the file and completed the probe. A rejection keeps the available lint reason. Unsupported log sources and unreadable YAML have separate reasons. This provides the dynamic inventory for M01. The controlled EVTX experiment contract remains under M04 and M09. See [[Database Design]], [[API Architecture]] and [[Test Cases]].

## ADR-023 Offline process-creation relationship domain

**2026-12-11 · Implemented at the user's request.** Use M02 as the first post-M01 offline slice. Reuse pySigma's expanded conditions to construct a typed Boolean predicate. Define the shared domain as default-taxonomy Windows process creation with declared Sysmon EventData fields, each an optional string of up to 512 characters. The alphabet is printable ASCII plus the three Unicode windash variants. Canonicalize ASCII case. A null predicate tests absent fields. An empty string remains present, and field-reference equality requires two present fields.

Use Z3 4.15.4 to solve individual, shared and exclusive regions within a request budget. Group wildcards and normalized expansions retain their Boolean semantics. Raw Sigma regex, unknown fields and literals outside the domain receive explicit unsupported results. Timeouts and solver uncertainty remain recorded query outcomes. Check every returned model with an independent predicate evaluator. Persist exact revisions, source hashes, profile, budget and query evidence. See [[Backend Architecture]], [[API Architecture]] and [[Test Cases]].

## ADR-024 Offline detection runs and immutable event inputs

**2026-12-12 · Implemented at the user's request.** Add a Detection runs workspace for one user-supplied Sysmon Process Create JSON artifact. Keep the Studio as the source and validation workspace with a link to run the active revision. Run each selected revision independently with the pinned executable and mapping. Require a completed scan and verify the input identity of each match before deriving the counts and comparison sets. Use the input hash, exact revision UUIDs and match row numbers to join evidence. Record capture attribution as unknown.

Register immutable inputs and a client request UUID before invoking the matcher. Finalize the revision outcomes in a single transaction and recover an expired pending attempt as interrupted. Preserve schema 9 evidence and the ADR-011 decision on the retired instructor demo. Revisit the artifact contract when M04 delivers attributed captures and M09 adds collateral rules. See [[Offline Detection Runs]], [[Database Design]] and [[Test Cases]]. [Pinned Chainsaw source](https://github.com/WithSecureOpenSource/chainsaw/blob/v2.16.5/src/main.rs)

## ADR-025 VMware Workstation guest operations for the M03 lab controller

**2026-12-13 · Implemented by the M03 owner.** Use the existing VMware Workstation host with a Windows 10 Pro guest on a host-only network. Use the snapshot `clean-baseline` as the verified reset point. Drive every run from the host with `vmrun` guest operations as a local lab account. This selects the hypervisor and transport that KI-02 left open. Guest operations need no network path, so the guest stays isolated.

Pass run parameters as copied files and run each phase from a generated `.cmd` wrapper. This avoids `vmrun` argument quoting faults, which were observed as `INFRA_ERROR` runs. Export the Sysmon channel in the guest before rollback, check its hash on both sides and record times in guest UTC. Keep the guest password DPAPI-encrypted on the host and keep run evidence local.

Revisit the decision if the team moves the lab to another hypervisor, if the M05 oracle needs a different channel, or if a full-channel export proves too slow for M07 budgets. See [[Windows Lab Controller]] and [[Known Issues]].

## ADR-026 Restrict the pilot and separate guest execution from evidence review

**2026-12-13 · Implemented during the requested review of PR #1.** Preserve ADR-025’s VMware transport. The supplied interface accepted command text and a failed restore could leave a completed status. Until a reviewed M05 procedure contract is available, constrain the host and guest to the fixed run-ID marker. Require an explicit VM target, pin the clean snapshot and XML, lock the VM across output directories, and report a failed final reset as an infrastructure error.

M10 accepts a local file pair through M11. The application neither starts a VM nor consumes a guest password. A reviewer can use a separate machine and replay the transfer checks without the guest. Schema 11 stores the unmodified bytes under a unique ID and retains failed attempts for inspection. The parser distinguishes historical marker records from the versioned host format. It checks consistency only. Revisit after live cancellation, reviewed M05 inputs, M04 attribution and a controlled capture-to-matcher experiment. See [[Windows Lab Controller]], [[Database Design]] and [[Test Cases]].

## ADR-027 Group the application in Code and use the shared reports

**16 December 2026 · Implemented at the project owner’s request.** Use `Code/` as the working directory for software, test fixtures, lab scripts and verification tools. This keeps application-relative paths consistent with the recorded offline evidence. Resolve the SQLite and matcher defaults from the existing repository-level `data/` directory so moving the application preserves both workspaces. The current documents live in `Reports/`. [[Project Scope]] records the local baseline archive, and [[Development Setup]] covers startup and validation.

## ADR-028 Independent time limits for Studio solver checks

**17 December 2026 · Implemented at the project owner's request.** Give each solver check in Studio up to 15 seconds, so a timeout on one check leaves time for the remaining regions. Preserve the ADR-023 domain and uncertainty rules. Record the budget scope with new evidence and interpret older records as total-budget comparisons. See [[Frontend Architecture]], [[API Architecture]] and [[Test Cases]].

## ADR-029 Bounded Sigma regex in the formal domain

**17 December 2026 · Implemented at the project owner's request.** Extend ADR-023 with `process-creation-strings-v2`. Translate the supported regex syntax into Z3 regular languages over the existing bounded field alphabet. Preserve case when it affects matching, and check generated witnesses against the original regex using RE2. Record unsupported constructs explicitly. Earlier comparisons retain their recorded profile version. See [[Backend Architecture]] and [[Test Cases]].

## ADR-030 Retry supported Chainsaw modifier rejections

**17 December 2026 · Implemented at the project owner's request.** Extend ADR-022 and ADR-024 with one compatibility retry after Chainsaw 2.16.5 rejects supported `contains|windash` or `re|i` terms. Use pySigma's bounded dash expansion, preserve the conjunction of selectors on a repeated field, and carry the regex case flag into the pattern. Keep the original saved bytes and record the temporary rule's hash and original lint reason. Version the probe fingerprint and retain the original evidence. Chainsaw 2.18.1 admits both modifiers but expands internal dashes differently from pySigma. Keep field-to-field equality unsupported in Chainsaw pending a representation that preserves its semantics. See [[Offline Detection Runs]] and [[Test Cases]].
