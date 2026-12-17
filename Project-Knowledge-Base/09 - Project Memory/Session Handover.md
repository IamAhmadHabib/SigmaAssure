---
status: current
last-updated: 2026-12-17
tags:
  - sigmaassure
  - project-memory
  - handover
---

# Session Handover

## 2026-12-17 · Present tests and reopen the workspace

Double-click [Start-SDS-Tests.cmd](../../Code/Start-SDS-Tests.cmd) for live panel questions. Choose the deterministic timeout check for a quick demonstration of Unresolved. The full suite runs the current checkout's tests. The historical 57/58 rehearsal remains its own result. On this machine port 8000 was already serving SigmaAssure, so the old launcher failed to bind a second server. The updated default launcher opens that workspace. See [[Development Setup]] and [[Test Cases]].

## 2026-12-17 · Compare both rules against the same event

In the default workspace, compare Inventory (two paths) with Downloads or Notes. Program Files appears under **Left only**, Downloads under **Both rules**, and Notes under **Right only**. Each example shows the same fields above the two rule outcomes. Refresh an older browser tab to load the new frontend. See [[Frontend Architecture]] and [[Test Cases]].

## 2026-12-17 · Explain the formal comparison results

The default preview was restarted with its existing library. Rerun a comparison to generate field checks and use the **Both rules** row to explain why the same hypothetical event matches both rules. The original solver budgets and formal profile still apply. Previously saved records retain their evidence and can be reopened. See [[Frontend Architecture]] and [[Test Cases]].

## 2026-12-17 · Live demo workflows

Use the default workspace at [port 8000](http://127.0.0.1:8000/). The [manual guide](<../07 - Testing/Feature Map and Manual Test Guide.md#verified-demo-pairs>) points to the bundled revisions and explains the deliberately bounded Unresolved result. Start with Inventory (two paths) versus Downloads or Notes to show all three Venn regions. Open **Lab runs** for the two completed original pairs. In **Detection runs**, use the synthetic sample with the Inventory rule, or use the saved lab marker scans for the private derived inputs. The preview and default services were restarted with their existing databases. No VM is needed to revisit these results. See [[Test Cases]] for measured outcomes and [[Pending Tasks]] for attribution and acceptance work.

## 2026-12-17 · Chainsaw modifier compatibility

The pinned corpus rerun measured 1,192 loaded of 1,193. The default workspace stores the new probe results for the verified revision IDs and hashes. The `fieldref` rule remains skipped. The original baseline and v3 results use distinct fingerprints. See ADR-030 and [[Test Cases]] for the corpus, synthetic match checks and local report.

## 2026-12-17 · Rule comparison Venn diagram

**Compare rule logic** shows a themed Venn diagram based on the recorded solver outcomes, including rules proven empty. Both normal previews serve the new frontend. See [[Frontend Architecture]] and [[Test Cases]] for browser verification and the existing Chainsaw compatibility evidence.

## 2026-12-17 · Formal regex support

Rule Studio uses the versioned v2 formal domain. The default library census found 1,169 translatable revisions out of 1,194. The WSL and non-default Xwizard pair produced **Overlap** in Chrome. The Xwizard COM object pair still encountered solver timeouts. Earlier results retained their original profile versions. See ADR-029 and [[Test Cases]].

## 2026-12-17 · GitHub publication policy

The owner authorized verified and scoped changes to be published to the configured GitHub repository whether public or private. The public origin is approved for the queued Rule Studio updates through `c598c18`. Reviewed the outgoing changes and validated the 43-note vault against the remote baseline. Follow [[Development Setup]] for future publication. KI-11 in [[Known Issues]] records the historical report review.

## 2026-12-17 · Default preview restored

Reproduced the stale request schema on port 8000 and restarted its Uvicorn process against the existing library. Chrome received HTTP 201 for the reported Xwizard comparison and rendered the supported Lab Inventory self-comparison as **Equivalent**. The Xwizard rule has an unsupported raw regex in the formal domain. See [[Test Cases]] and [[Development Setup]].

**Publishing.** The configured GitHub origin still reports public visibility. The recovery evidence is recorded locally pending a private destination.

## 2026-12-17 · Independent Studio time limits

**Compare rule logic** requests up to 15 seconds per solver check. Chrome verified that both exclusive checks still ran and found models after **Both rules** exhausted its limit on the Whoami pair. The verdict remained unresolved. Earlier evidence still reports its original total budget. See ADR-028 and [[Test Cases]].

**Publishing.** The configured GitHub origin reports public visibility. Local verification and commits are recorded while the private publication destination is pending.

## 2026-12-17 · Studio solver budget

**Compare rule logic** sends 5,000 ms per selected pair. Chrome verified the updated budget, an equivalent pair, an unsupported regex case and a remaining shared-region timeout. See [[Test Cases]] for paired runs and KI-09 in [[Known Issues]] for follow-up. The approved evaluation target is 25 eligible pair queries under [[Objectives]]. The planned snapshot impact workflow is described in [[Change Assessment]].

**Publishing.** GitHub reports the configured origin as public. The project requires a private publication destination. The verified update is committed locally pending a private destination.

## 2026-12-17 · Evaluation PowerPoint revision

Present `Reports/SigmaAssure SDS Presentation - Evaluation.pptx`. Keep `SigmaAssure Demo Screens.html` beside it. Slides 7, 12 and 17 link to the viewer. The figures and slide numbering match the existing viewer. The source deck remains available locally. The cover retains the team’s 17 December date. The faculty guide gives the evaluation start date but does not list the group slot.

Allow 10 min 48 s for the slides, 3 min 30 s for the shared demo and 5 min 42 s for handoffs and questions. Keep the assignments below. Junaid now has 90 seconds on slide 14. Slide 17 notes still give each presenter 70 seconds.

Slide 14 pairs each SRS concern with evidence or planned work. Slide 15 shows the 36.7% weighted and 25% complete-only estimates together. Slide 17 centers the original full Overview capture. Slide 18 links four test IDs and requirements to observed results. The synthetic exhibits, operator-reported Windows pilots, unresolved solver timeout and pending live M12 benchmark retain their separate status.

**Verified.** Inspected 19 PowerPoint renders at 1920 × 1080 and all 19 slides in native Slide Show. Confirmed ten image digests against SDS 1.2, the full Overview capture against the viewer, 19 note bodies, the three relative viewer links and picture proportions. Edited and reopened the first and last populated rows on all three native tables in a disposable copy. The released PowerPoint SHA-256 starts with `2fa104074eb32919`. `Start-SDS-Demo.cmd --check` served the three expected disposable workspaces. See [[Test Cases]] and [[Development Setup]].

**Next.** Rehearse on the classroom projector with all three presenters and confirm the official slot. Keep the PowerPoint, viewer, render files and demo snapshots local. Only the vault changes are published.

## 2026-12-17 · SDS presentation and rehearsal

Present `Reports/SigmaAssure SDS Presentation.pptx` (19 slides). The local deck supersedes the earlier Spaces versions. The connection to the private deck stopped working before the final design and slide limit were applied. Keep the presentation and `Reports/SigmaAssure Demo Screens.html` on the presenting computer. The local restart brief is `Reports/SigmaAssure New Chat Prompt.txt`. These presentation materials stay local.

Allow 10 min 23 s for the talk, 3 min 30 s for the demo and about six minutes for handoffs and discussion. Ahmad covers slides 1–4 and 8–11. Zurriat covers 5–7, 12–13 and 15. Junaid covers 14 and 16. The three members share the demo on 17. On 18 Junaid explains testing and Zurriat walks through the traceability rows. Junaid concludes on 19 and Ahmad invites questions.

Slides 5–13 each contain one diagram except slide 7, which pairs the detection engineer and evaluator use cases at the team’s request. Follow the architecture (3.1, 3.3), two actors (2.1, 2.2), class model (3.20), import activity and sequence (3.4, 3.23), offline states (3.41), logical ERD (3.42) and SQLite tables (3.44). The ERD describes the full design. SQLite shows current records. Slide 14 answers the SRS review. The 1,193-rule SigmaHQ sample on slide 2 differs from the full 1,203-rule library on slide 17. Explain the two 57/58 rehearsal results separately from the SDS run of 58/58.

Double-click `Code/Start-SDS-Demo.cmd` on the prepared laptop. See [[Development Setup]] for the tab order and [[Test Cases]] for the Chrome rehearsal and timeout fallback. The deck cites the 36.7% weighted estimate and the 25% complete-only figure. Live M12 measurements remain pending. The directory move at `42c3add` passed the hosted knowledge-base workflow. The demo records and the reference deck remain local.

## 2026-12-16 · Presentation workspace

From the repository root, run `.\Code\Start-SigmaAssure.cmd preview` and open [Rule Library](http://127.0.0.1:8766/#library). It had 1,203 active rules at verification. The default launcher uses port 8000 and showed five. No demo records were inserted. See [[Test Cases]] and [[Development Setup]]. Both launch checks ended with the servers stopped.

Use `Code/` for all project commands, including fixture paths recorded in earlier reports. Use `Reports/` for the three current documents and their unchanged evidence. Local examples and faculty guidelines live in `Resources/Examples/` and `Resources/Guidelines/`. Historical documents and identical extra copies are in `Resources/Archive/`. Existing SQLite backups and the earlier Python environment were retained in `data/backups/`. [[Pending Tasks]] covers review and rehearsal. No lab or benchmark milestone changed.

## 2026-12-14 · Private report copies

The project owner requested these three Word documents in the private repository under `Reports/`. [Scope 1.1](<../../Reports/SigmaAssure Final Scope.docx>) and [SRS 1.3](<../../Reports/SigmaAssure Final SRS.docx>) match the existing root copies byte for byte. [SDS 1.2](<../../Reports/SigmaAssure Final SDS v1.2.docx>) is the latest saved Word file. SHA-256 prefixes in that order are `54bd861e6d869803`, `6beebce1752cf84c` and `189e2152f3fb0e08`. All three Word packages passed integrity checks.

The saved SDS differs from the reviewed export text in two history dates. The 1.1 and 1.2 entries now read 12 and 13 December respectively. The prior PDF stays local. Before distributing a new PDF, export it from the shared Word copy and verify the dates. The checks below describe the earlier export. See [[Project Scope]], [[Pending Tasks]] and [[Known Issues]] for authority, review and retention.

## 2026-12-14 · SDS 1.2 for supervisor review (earlier export)

The initial 1.2 Word export and PDF each had 127 physical pages, including the cover and preliminary pages. The team’s saved Word edits were retained. The previous 158-page PDF and its separately edited Word source were unchanged.

**Navigation.** The unsigned declaration and approval form are on i and ii. The 54 abbreviations are on vii and the use case index is on xiv. Sections 2.6–2.7 group the requirements on printed pages 23–32. The activity, class, sequence and state diagrams start on pages 40, 48, 51 and 60 respectively. Chapter 4 starts on 73 and Chapter 5 on 85. The direct comparison starts on 88 and the traceability matrix on 92.

**Verification.** The Word and PDF page counts agreed. All 100 requirement statements matched the SRS and all 100 matrix entries matched the saved report. The 72 figure captions shared pages with their images. All 14 screenshot digests and three evidence digests matched. Checked 301 Word page references, 138 PDF bookmarks and 650 internal PDF links, including 96 links between UC-01–UC-16 and their diagrams. There were no blank pages or missing destinations. Both delivered files matched the reviewed copies. SHA-256 prefixes are `a7f14dc8a1cba979` for Word and `66bcff1e43a03628` for PDF.

**Vault checks.** All 43 notes passed validation with zero errors or warnings. All ten validator tests passed.

**Next.** Refer to [[Testing Strategy]] and [[Test Cases]] for the existing observations at application snapshot `b426b1b`. This revision changed report presentation only. No new application tests, guest trials, signatures or submission were recorded. [[Pending Tasks]] covers supervisor review and confirmation of the progress calculation.

## 2026-12-13 · SDS 1.1 (earlier review copy)

Use the separate local review files `Reports/SigmaAssure Final SDS v1.1.docx` and `Reports/SigmaAssure Final SDS v1.1.pdf`. They preserve the team's saved edits and the original SRS formatting. The existing unversioned files remain untouched. Both versions stay local because the front matter identifies the students. The declaration on ii and the approval page on iii are unsigned. Review the wording, including the statement on assistance, before signing. No approval or submission was made.

**Navigation.** Abbreviations occupy viii–ix. The index on xviii links UC-01 to UC-16 in §2.5.2 to their respective activity and sequence diagrams. The activity, class, sequence and state models start on printed pages 59, 67, 70 and 87. The comparison design is in §3.9, the direct matcher results in §5.2.2, business rule tests in §5.2.3 and the traceability matrix in §5.5. See [[Testing Strategy]] and [[Test Cases]].

**Document verification.** The 158-page Word export retained all 100 SRS requirement texts with 100 distinct matrix records. All 72 numbered figures share a page with their images. All 14 Chrome captures and three verification records matched the source digests. The 355 Word page references, 138 PDF bookmarks and 758 PDF links reached the expected pages, including 96 links between use cases and models. Both delivered files matched the reviewed bytes. SHA-256 prefixes are `c5c493cfa4226c14` for Word and `6472029ce17229a5` for PDF.

**Vault checks.** The validator checked 43 notes with zero errors or warnings. All ten validator tests passed.

**Next.** Use [[Pending Tasks]] to confirm the scoring basis in §4.1 with the supervisor. The weighted estimate includes partial credit. The evidence still concerns application snapshot `b426b1b`, the six offline checks and the separate controller pilot. This was a document revision. No new application run or live benchmark was added.

## 2026-12-13 · SDS 1.0 (initial export, historical)

The local reports are `Reports/SigmaAssure Final SDS.docx` and `Reports/SigmaAssure Final SDS.pdf`. They use the SRS cover, styles and numbering. Institutional copies remain local because the cover lists student identifiers. The earlier signature and similarity material belong to the SRS. No signature, portal submission or approval has been recorded for the SDS.

**Report checks.** The 132-page Word export has 72 numbered figures. All 100 SRS statements matched the source and have unique traceability entries. The 16 activity and sequence pairs, 14 Chrome image digests, 231 page references, all corresponding PDF link targets and three verification file digests were checked. The report copies match the reviewed files byte for byte. The SHA-256 prefixes are `13d991bf1439cdaf` for Word and `1cabab8aea31b161` for PDF. The 43-note validator reported zero errors and warnings. All 10 validator tests passed.

**Evidence.** Application snapshot `b426b1b`. [[Test Cases]] links both verification transcripts and the synthetic replay record in `Reports/Verification/`. All 58 backend methods passed in 26.308 seconds, and the offline controller checks passed. Keep KI-09 open for the earlier variable solver timeouts. Standalone Chainsaw reproduced the saved records and output hashes in six direct runs. The comparison at §9.2.2 is offline. Guest observations at `802db9a` remain owner-reported. No live discovery, cost or collateral comparison was measured. See [[Testing Strategy]].

**Next.** Review the implementation accounting in §8.1 with the supervisor. The numerator includes 12 built items, three pilot items and half of 14 partial items. This is 22 of 60 or 36.7%. Counting the built and pilot items alone gives 15 of 60 or 25%. Verify demonstrable contributions, approval and portal requirements in [[Pending Tasks]]. The report introduces no change to the software or approved baseline.

## 2026-12-13 SDS planning review (earlier session)

The [nine-page report plan](<../../Resources/Planning/SigmaAssure SDS - Readiness and Report Plan.docx>) covers the five supplied documents and the anonymous SRS remarks. It is a planning draft. Start the final SDS from a separate copy of the SRS. Pages 2–5 map the structure, capabilities and 16 use cases. Pages 6–9 cover [[Testing Strategy]], sample traceability, contributions and release checks.

The application snapshot is `b426b1b`. The saved offline comparison `38e78f36-3707-4959-b4a8-1bbfc5c4a986` matched rows 1 and 2 on revision 1 and row 1 on revision 2. It compares rule revisions on fixed events. The M12 live comparison remains a proposal. The prior backend run passed 57 of 58 methods with three timed-out subcases in one method. No application tests were rerun during the planning review.

Reviewed every Word-rendered page and checked 29 source targets locally. Vault validation covered 43 notes with zero errors or warnings. All 10 validator tests passed. The two guideline files and Eclipse sample belong in the local Reports folder. Institutional files and the local regression log may be absent from a fresh checkout. See [[Pending Tasks]] for the supervisor review and the remaining report work.

## 2026-12-13 · M03 review and Lab runs integration

**State.** PR #1 was already merged as `302e720`. [Host controller](../../Code/lab/m03/run-m03.ps1), [checks](../../Code/lab/m03/controller-checks.ps1) and [guest runner](../../Code/lab/m03/guest-runner.ps1) now restrict the transport pilot to its fixed marker. [Lab intake](../../Code/backend/lab_runs.py), [migration](../../Code/backend/migrations/011_lab_runs.sql) and [workspace](../../Code/frontend/src/LabRuns.tsx) implement **Lab runs**. Install the updated backend requirements and rebuild per [[Development Setup]]. No VMware access is required to inspect files.

**Verification.** Five lab tests, six offline controller simulations, both PowerShell checks, build, Chrome and both schema upgrades passed. Full backend run had 57 of 58 methods passing. See KI-09 in [[Known Issues]] and [[Test Cases]]. The original two VMware runs are owner-reported. No raw run pair was available here.

**Next.** Zurriat should requalify this host revision and provide the private original pairs. Ahmad can verify the transfer in **Lab runs** and proceed with M04 attribution. Junaid and Zurriat should agree on the M05 schema and independent verification before widening the pilot. See [[Windows Lab Controller]], [[Current Project State]] and [[Pending Tasks]].

## 2026-12-13 · M03 first repeatable guest run

**Current implementation.** The host runs [run-m03.ps1](../../Code/lab/m03/run-m03.ps1) against the VMware Windows 10 guest. Each run reverts to `clean-baseline`, checks the prerequisites and runs one command with a run ID and timeout. It exports and hashes the original Sysmon EVTX before rollback and writes `run.json`. See [[Windows Lab Controller]] and ADR-025 in [[Architecture Decision Records]].

**Changed paths.** [Controller](../../Code/lab/m03/run-m03.ps1), [guest runner](../../Code/lab/m03/guest-runner.ps1), [setup scripts](../../Code/lab/m03/setup/1-guest-setup.ps1), [guest record](../../Code/lab/m03/records/lab-config.json), [pinned Sysmon config](../../Code/lab/m03/records/sysmonconfig.xml) and `.gitattributes`.

**Verified.** `RUN-20261213-010858-2c473e` and `RUN-20261213-011023-ae0240` completed with all preflight checks passing. Each EVTX contains the test's Event ID 1 with its PID, and its hash matched in the guest and on the host. Run 2 found no artifact from run 1. Four earlier `INFRA_ERROR` runs show failures are recorded and rolled back. Run evidence is local under `C:\SigmaAssure\runs`. See [[Test Cases]].

**Resume.** M04 can attribute the two EVTX files from the recorded window and root PID. Agree the M05 manifest and verify step, then test cancellation and manifest allowlisting. The baseline estimate is 35.0%, or 31.3% across 67 requirements. See [[Pending Tasks]] and [[Current Project State]].

## 2026-12-12 · M09 and M10 offline detection

**Current implementation.** In **Detection runs**, select a saved revision and a Sysmon Event ID 1 JSON file. Add another revision of the same rule for retained, gained and lost records. Studio **Validation → Run against events** preselects the open revision. Run evidence and exact event bytes are downloadable. Schema 10 records fixed arguments, matcher identity and exact input hashes, and recovers expired attempts as interrupted. See [[Offline Detection Runs]] and ADR-024 in [[Architecture Decision Records]].

**Changed paths.** [Detection execution](../../Code/backend/detection_runs.py), [run storage](../../Code/backend/detection_store.py), [schema 10](../../Code/backend/migrations/010_detection_runs.sql), [workspace](../../Code/frontend/src/DetectionRuns.tsx), [evidence view](../../Code/frontend/src/DetectionRunDetail.tsx) and [backend coverage](../../Code/backend/tests/test_detection_runs.py).

**Verified.** Five detection-run tests and the frontend build passed. Chrome 153 completed the comparison, quiet result, rejection, input error and download paths. Both regular previews serve schema 10 with unchanged fingerprints for all eight earlier tables. The full backend regression passed 52 of 53 test methods. M02 had two fixture timeouts. The Base64 offset timeout reproduced on pre-change `32f0265`. See KI-09 in [[Known Issues]], [[Test Cases]] and [[Development Setup]].

**Resume.** Continue from the pending controlled baseline and attributed capture schema when the M04 inputs are available. M09 needs experiment-linked collateral results. M10 still needs full experiment and repeatability lineage. The offline implementation estimate is 25.4% across the 67 listed requirements. See [[Current Project State]] and [[Pending Tasks]].

## 2026-12-11 · M02 offline milestone

**Current implementation.** M01 and M02 are complete for their published domains. Open any saved rule and choose **Conditions → Compare rule logic** to compare it with another saved revision. The result shows exact source identities, the relationship, individual and regional queries, and abstract witnesses or reasons for unresolved results. Schema 9 stores the evidence by comparison UUID. See ADR-023, [[API Architecture]] and [[Frontend Architecture]].

**Changed paths.** [Typed predicate translation](../../Code/backend/formal_ir.py), [Z3 engine](../../Code/backend/formal_solver.py), [schema 9](../../Code/backend/migrations/009_formal_comparisons.sql), [comparison dialog](../../Code/frontend/src/FormalCompareDialog.tsx) and [semantic fixtures](../../Code/backend/tests/test_formal_relationships.py).

**Verified.** All 36 semantic fixtures resolved with the independent evaluator, and 48 backend tests passed. Chrome verified historical revision selection, each main relationship, empty and unsupported states, timeout evidence, and export and retrieval. The M01 evidence regression passed. Backups and table fingerprints verified the schema 9 migration on ports 8000 and 8766. Both regular previews passed the read-only Chrome check. See [[Test Cases]].

**Status.** The user's 20% overall milestone has been reached without running a VM. The baseline estimate is 22.5%, and the conservative baseline-plus-extensions estimate is 20.1%. Pending experiments and supervision decisions are in [[Pending Tasks]].

## 2026-12-11 · M01 completion and M02 handoff

**Current implementation.** All five M01 requirements are implemented. Use **Import folder → Corpus identity** to pick the pinned SigmaHQ snapshot, then **Verify and import**. After import, **Check matcher load** checks the exact saved sources with Chainsaw. **Validation** shows the result for an individual revision. See ADR-022, [[API Architecture]] and [[Feature Map and Manual Test Guide]].

**Changed paths.** [Trusted manifest](../../Code/backend/reference/sigmahq-windows-process-creation.json), [manifest verification](../../Code/backend/corpus_snapshot.py), [matcher runner](../../Code/backend/matcher.py), [migration 008](../../Code/backend/migrations/008_corpus_evidence.sql), [folder dialog](../../Code/frontend/src/FolderImportDialog.tsx) and [Studio matcher panel](../../Code/frontend/src/MatcherLoad.tsx).

**Verified.** Chrome 153 verified 1,193 pinned sources and kept every SHA-256 and original revision ID. Chainsaw loaded 1,105 and recorded 88 skips with precise lint diagnostics. Mixed fixtures and mismatch checks passed, along with 43 backend tests and the production build. Backed up previews on ports 8000 and 8766 and verified that schema 8 preserved all rule, revision, provenance, display metadata and profile-assessment fingerprints. See [[Test Cases]].

**Next.** The user asked to continue offline without intervention until the overall FYP reaches at least 20%. The post-M01 estimate is 15%. Proceed with M02's shared domain, typed predicates, Z3 results and independent fixtures. Keep the captured-event experiments separate. See [[Current Project State]] and [[Pending Tasks]].

## 2026-12-11 · Reference-led workspace and module status

**Current implementation.** Overview has 7-, 14- and 30-day activity, coverage and severity charts. Library has combined metadata filters and numbered pages. Studio shows wide YAML with Properties and a Windows platform logo. Validation and Conditions open in their own tabs. Comparison can collapse unchanged context. See ADR-021, [[Frontend Architecture]] and [[Rule Engineering Studio]].

**Changed paths.** [Overview](../../Code/frontend/src/LibraryOverview.tsx), [Library](../../Code/frontend/src/RuleLibrary.tsx), [Studio](../../Code/frontend/src/RuleStudio.tsx), [workspace CSS](../../Code/frontend/src/workspace-panels.css), [rule metadata](../../Code/backend/rule_metadata.py) and [migration 007](../../Code/backend/migrations/007_rule_display_metadata.sql). The v4 profile and original rule sources retain their prior validation semantics.

**Verified.** Chrome 153 checked both themes with a disposable pinned-corpus copy and read-only smoke checks on local ports 8000 and 8766. Verified backups and SHA-256 fingerprints of the rule, revision, provenance and assessment tables through schema 7. See [[Test Cases]] for counts, the viewport checks and local evidence names.

**Next.** M01 is 80% by the five-requirement audit. Verify folder identity against a pinned manifest for FR-01.1, then join pinned matcher load statuses to exact saved revisions for FR-01.4. The full SRS baseline estimate is 13%. See [[Current Project State]], [[Feature Map and Manual Test Guide]] and [[Pending Tasks]].

## 2026-12-11 · M01 profile v4

**Current implementation.** The static profile is `windows-process-creation-v4` and adds `base64offset|contains` and `fieldref` through the existing parser and eligibility pipeline. Versioned assessments and original revisions remain available. See [the validator](../../Code/backend/validation.py), [the profile identifier](../../Code/backend/models.py), ADR-020 and [[Functional Requirements]].

**Verified.** Chrome 153 reimported all 1,193 files from SigmaHQ commit `97a340da810a1dc0a0f937caf462c912a9923528` in a disposable v3 library copy. All 1,193 passed with zero failed and zero outside profile. All five previous exclusions were promoted and original hashes and revision UUIDs matched the v3 report. Both regular previews now serve v4 and preserve their original revisions and earlier assessments. See [[Test Cases]] and [[Feature Map and Manual Test Guide]].

**Pending.** Retain separate v1 through v4 corpus reports. Verify M02 and M09 semantics with pinned event inputs and a mapping. Checkout identity and matcher load inventory remain in [[Pending Tasks]].

## 2026-12-11 · M01 profile v3

**Current implementation.** The static profile is `windows-process-creation-v3` and accepts the exact chains `contains|windash`, `re` and `re|i`. Versioned assessment rows preserve validated source and prior findings. Source changes are in [the eligibility validator](../../Code/backend/validation.py) and [the profile identifier](../../Code/backend/models.py). See ADR-019 and [[Functional Requirements]].

**Verified.** Chrome 153 reimported the same 1,193 files from SigmaHQ commit `97a340da810a1dc0a0f937caf462c912a9923528`. The counts were 1,188 passed, five outside profile and zero failed. All files used the same source hashes and revision UUIDs as the v2 run. Use a disposable copy of the earlier QA library to reproduce the reimport. Verified backups and restarted both regular previews on v3. Port 8766 shows 1,188 eligible out of 1,193 active rules. See [[Test Cases]] and [[Feature Map and Manual Test Guide]].

**Pending.** Retain separate v1, v2 and v3 corpus reports. Confirm normalized matching for the admitted modifiers against pinned evidence under M02 and M09. `base64offset|contains` and `fieldref` remain excluded. See [[Pending Tasks]].

## 2026-12-11 · M01 profile v2 and rule workspace controls

**Current implementation.** The active profile accepts the `contains|all` chain for lists of at least two strings and unmodified scalar `null`. Schema 6 preserves validation at save and adds current profile assessments. Import progress stays visible at the top of the dialog. Studio searches every active rule through server-side pages. The Overview shows metrics and rule links. Use the sidebar's remove icon for custom views. In the unfiltered Library, check a page and select all rules to confirm one soft deletion. See ADR-017 and ADR-018, [[Feature Map and Manual Test Guide]] and [[API Architecture]].

**Changed paths.** [Validation](../../Code/backend/validation.py), [schema 6](../../Code/backend/migrations/006_rule_profile_validations.sql), [storage](../../Code/backend/store.py), [folder dialog](../../Code/frontend/src/FolderImportDialog.tsx), [Library](../../Code/frontend/src/RuleLibrary.tsx), [Studio](../../Code/frontend/src/RuleStudio.tsx) and [workspace navigation](../../Code/frontend/src/App.tsx).

**Verified.** Chrome 153 reimported the same 1,193 pinned rules. Passes increased from 698 to 1,065, with 128 outside profile and zero failures. All original hashes and revision UUIDs matched. Tested whole-library deletion only on the disposable 1,196-rule database. All 35 backend tests and the production build passed. Verified backups and fingerprints on both regular previews. Port 8766 has 3,164 active rules and port 8000 has five. See [[Test Cases]].

**Pending.** Keep the v1 and v2 corpus reports as separate evidence. Verify formal and matcher semantics for `contains|all` and `null`, checkout identity and runtime rule-load states. See [[Pending Tasks]] and [[Functional Requirements]].

## 2026-12-11 · M01 SigmaHQ folder intake

**Current implementation.** Open **Rule Library → Import folder** to validate nested YAML and inspect **Passed**, **Outside profile** and **Failed**. The live report can be filtered and downloaded before closing. Saved files link to original revision 1, where **Folder provenance** shows recorded source information. Optional commit input is caller-reported. See ADR-016, [[Functional Requirements]] and [[Feature Map and Manual Test Guide]].

**Changed paths.** [Corpus intake](../../Code/backend/corpus.py), [schema 5](../../Code/backend/migrations/005_corpus_sources.sql), [rule API](../../Code/backend/main.py), [folder dialog](../../Code/frontend/src/FolderImportDialog.tsx) and [Studio provenance](../../Code/frontend/src/CorpusSources.tsx). See [[API Architecture]], [[Database Design]] and [[Frontend Architecture]] for contracts and dependencies.

**Verified.** All 32 backend tests and the production build passed. Chrome 153 imported 1,193 rules from the pinned SigmaHQ process-creation folder with 698 passed and 495 outside profile. A second folder showed one passed, one outside profile and three failed. Checked every exported upstream hash, pause and resume, duplicate handling and diagnostics. The existing previews on 8000 and 8766 were migrated with verified backups and tested in Chrome without uploading the corpus to them. See [[Test Cases]].

**Pending.** M01 needs independent pinned-checkout verification and a matcher load-state inventory. Preserve the report JSON when sharing reproducible evidence. Runtime and benchmark work remain in [[Pending Tasks]].

## 2026-12-11 · Library selection and module test guide

**Current implementation.** **Delete … selected** appears beside Export for checked Library rows. Confirmation lists the selected rules and submits their latest revision IDs atomically. Deleted rules leave all active views and retain their read-only lineage. Exact reimports restore the prior rule and revisions. Active stars fill yellow in both themes. See ADR-015, [[API Architecture]] and [[Database Design]].

**Verified.** All 29 backend tests and the production build passed. Chrome 153 covered the Library and Studio flows, both themes, selection visibility, cancellation, single and batch deletion, old source links and reimport. Both live previews passed non-mutating checks. Backups and revision fingerprints verified that schema 4 preserved all five revisions on 8000 and all seven on 8766. See [[Test Cases]].

**Module status.** [[Feature Map and Manual Test Guide]] maps the runnable app and remaining requirements against all 12 SRS modules and records the user walkthrough. Formal experiments, integrated matcher work and benchmark milestones remain in [[Pending Tasks]].

## 2026-12-11 · Field and ATT&CK diagnostics

**Current implementation.** **Validation** on a saved revision shows declared Sysmon fields and Enterprise ATT&CK 20.1 tag checks. The editor shows the same advisory details after **Validate**. ADR-014 and [[References]] record the static mapping and pinned catalog. The [backend implementation](../../Code/backend/rule_review.py) and [React review panel](../../Code/frontend/src/RuleReview.tsx) own the behavior.

**Verified.** Twenty-six backend tests and the production build passed. Chrome 153 exercised three YAML file imports, an invalid draft, advisory findings, revision-specific reports, the condition view and the source diff. The browser checks passed on both local previews with no failed requests. Before and after restart, port 8000 retained four revision fingerprints and port 8766 retained seven. See [[Test Cases]] and [[Development Setup]].

**Pending.** Confirm field availability with controlled benign guest telemetry and reconcile the formal replay requirement with ADR-011. See [[Pending Tasks]].

## 2026-12-11 · Light default and cobalt workspace

Light starts when the browser has no valid saved theme. Use the header to switch between Light and Dark. Dark uses #090909 for the sidebar and #111114 for the dashboard background. See ADR-013 and [[Frontend Architecture]].

Chrome verified both local previews, including reload persistence, blocked preference storage, charts, keyboard focus and 390 px layouts. The frontend build, 21 backend tests and 10 vault tests passed. See [[Test Cases]] and [[Pending Tasks]].

## 2026-12-11 · Navigation and appearance

**Current appearance.** Both local previews use slate-blue accents and a neutral active navigation row. The header switches between light and dark. The current browser remembers the choice. See ADR-012 and [[Frontend Architecture]].

**Verified.** Checked both previews in Chrome for theme persistence, keyboard focus, navigation, the 390 px layout, and YAML colors. The production build, 21 backend tests, 40-note vault validation and 10 vault tests passed. See [[Test Cases]] and [[Pending Tasks]].

## 2026-12-11 · Graphite rule review workspace

**Current implementation.** Overview holds the 7- and 14-day activity chart, validation coverage and recent rules. The Library supports filtering, server-side sorting, starred rules, browser-local saved views, and JSON selection export. The command palette finds rules by title, filename or Sigma ID.

**Studio.** Open a saved rule to inspect YAML, validation, Boolean conditions and immutable revision history. Duplicate a valid revision with a new Sigma ID and an exact source link. Replay was removed from the UI and API under ADR-011. The formal requirement and historical evidence are recorded in [[Functional Requirements]] and [[Test Cases]].

**Verification.** The production build, all 21 backend tests, the 40-note vault check and 10 vault tests passed. Chrome checked the main paths and widths from 320 to 1440 px. The default preview on port 8000 kept all three revision fingerprints after schema 3. The existing port 8766 preview was restored from the prior test library and kept all seven revision fingerprints.

**Next work.** Continue mapping diagnostics and ATT&CK validation. Confirm the formally approved Scope and SRS treatment of FR-EX.03 and VT-24 before making further replay changes. See [[Pending Tasks]].

## 2026-12-11 · Graph-led workspace and preview recovery

**Current implementation.** The shared header leads to the Library and Rule Studio. The Library has selectable 7- and 14-day UTC activity and validation coverage. The Studio shows replay outcome bars, source differences and case evidence. ADR-010 records the layout and replay availability contract. See [[Frontend Architecture]] and [[API Architecture]].

**Preview recovery.** Chrome reproduced the user-reported replay 404 on port 8766. The built frontend had updated while the server process was still serving its earlier routes. Startup now checks the API's replay capability. Saved YAML and revision editing stay usable when replay is unavailable. Both local previews were restarted with their original SQLite data. See [[Known Issues]] and [[Development Setup]].

**Verified in Chrome.** A full isolated-browser run exercised library controls, file imports, validation, source diff, saved and demo replay, evidence and 320–1440 px layouts with zero console errors or failed requests. The backend suite passed all 21 tests and the frontend production build passed. See [[Test Cases]]. The final Chrome 153 checks on both running ports also returned HTTP 200 for both replay revisions and showed the expected 1/2 and 2/2 counts.

**Next work.** Connect the existing revision comparison and case view to pinned Chainsaw and attributable benign guest evidence. The current demo uses the fixed synthetic case set. See [[Pending Tasks]].

## 2026-12-11 · Instructor replay demo

**Current implementation.** The Rule Library shows validation breakdown and 14-day activity charts next to the redesigned rule table. The Studio replays two built-in revisions or saved rule revisions against the same fixed synthetic case set. It shows per-case verdicts and evidence, source differences and replay outcome bars.

**How to demonstrate.** Open **Rule Studio** and select **Compare revisions**. Revision 1 passes one of two cases and revision 2 passes both. Select **Program Files launch** to inspect the recorded fixture fields and the changed match. See [[Rule Engineering Studio]] and [[Development Setup]].

**Verified.** All 20 backend integration tests, the frontend build, the vault validator and ten vault tests passed. Chrome verified the Library filter, both demo verdicts, evidence inspection, saved-rules replay and the inconclusive case at 1440 px, with the two workspaces also fitting at 390 px. See [[Test Cases]] for inputs and artifact names.

**Decision and next work.** ADR-009 records the demo boundary and the visual design. Continue with pinned Chainsaw, the benign guest baseline and persisted case/test evidence for full VT-24. Keep the demo case and its assertions as a separate fixture rehearsal. See [[Pending Tasks]] and [[Architecture Decision Records]].

## 2026-12-11 · Studio editing milestone

**Current implementation.** **New rule** and **Edit YAML** open the shared authoring dialog. **Validate** enables saving when YAML and Sigma checks pass. Imports retain screening outcomes even when a source needs repair. **History** and **Compare revisions** expose immutable saved versions.

**Data and contracts.** Schema 2 preserves pre-Studio IDs, YAML and hashes as revision 1. The original import key stays stable even after edits. Saves send a base revision ID and the backend reruns validation before a transactional insert. ADR-008 records the chosen design. See [[Database Design]], [[API Architecture]] and [[Frontend Architecture]].

**Verified.** Seventeen backend tests, ten vault tests and the production build passed. Chrome verified the Save gate, draft changes requiring revalidation, project and SigmaHQ imports, comparisons across three versions, reload persistence, a stale edit, and the 390 px layout. See [[Test Cases]] for the pinned upstream sources and outcomes.

**Local preview.** Backed up the workspace SQLite library before upgrading. The existing import retained its original fingerprint and was reused on retry. Both SigmaHQ examples were imported into the running library, and their saved revision 1 fingerprints matched the source files.

**Continue from here.** Implement the named condition and field-mapping diagnostics, rule duplication and matcher-backed replay. Keep the controlled benign guest baseline and evidence contracts on the agenda. See [[Pending Tasks]] and [[Rule Engineering Studio]].

## 2026-12-11 · Rule import milestone

**Current implementation.** The FastAPI and React application validates and imports one local Sigma rule at a time. SQLite retains filename, original YAML, SHA-256, timestamps and three validation outcomes. Search, outcome filters and the source inspector are working.

**Completed.** Added application and lockfiles, SQLite migration, health/validation/import/library APIs, responsive frontend and the Attio-derived design guidance. The main entry points are [backend/main.py](../../Code/backend/main.py) and [frontend/src/main.tsx](../../Code/frontend/src/main.tsx). See [[Development Setup]] to run it.

**Under development and pending.** Finish the Studio revision and authoring workflow, mapping and condition diagnostics, reviewed replay and the controlled benign guest baseline. No live matcher or local inference result is recorded. See [[Pending Tasks]] and [[Known Issues]].

**Recent decisions.** ADR-006 establishes immutable import snapshots and separate check outcomes. ADR-007 establishes the SigmaAssure visual language using the GitHub-hosted Attio reference. See [[Architecture Decision Records]].

**Verification.** Nine backend integration tests passed. React type checking and the Vite production build passed. Chrome verified a valid preview and import, upload retry, malformed paste diagnostics, search, filters, and reload persistence on a separate browser-test database. No application errors or 390 px horizontal overflow were observed. See [[Test Cases]] and [[Progress Log]].

**Published.** [Implementation commit](https://github.com/IamAhmadHabib/SigmaAssure/commit/582f71c8bd58b1adb37615a7d1d1db18b701fd0a) is on private main. The [hosted knowledge-base check](https://github.com/IamAhmadHabib/SigmaAssure/actions/runs/48768231900) passed. A separate Vite development check also verified the localhost API proxy.

**Next step.** Continue the guest baseline and define stable rule lineage alongside the Studio editor. Keep the independent validation stages and restore the current working state with [[Current Project State]].

## 2026-12-11

**Current status.** Requirements and documentation baseline prepared. The application is planned. No active implementation session or measured app/LLM test is recorded.

**Completed.** Scope v1.1 and SRS v1.3 amended. Original Word documents retained under Baseline-Documents. Project-Knowledge-Base initialized with graph navigation, root AGENTS.md, small Claude Code/Gemini CLI/Cursor entry points, validator and GitHub Actions workflow. Published the baseline to private `main` and recorded automatic publication after each verified change in [[Development Setup]].

**Currently under development.** No implementation is recorded. The first work item begins with the repository layout and a benign capture-to-replay slice.

**Pending priorities and blockers.** Confirm supervisor and committee status and the working ownership allocation. Scaffold the application, verify controlled guest feasibility, then agree case/revision/evidence contracts. Model measurements and transport selection are open. See [[Pending Tasks]] and [[Known Issues]].

**Recent decisions.** Reuse 12 modules. Keep the model local and optional, and use example prompting and deterministic validation. Compare frozen evidence with one intended input change. See [[Architecture Decision Records]].

**Changed files and where to resume.** Use the two revised DOCX files at the project root, the baseline copies, this vault, the root agent instructions, **scripts/** and **.github/workflows/**. [[System Architecture]] contains the proposed source layout. [[Current Project State]] will list real source directories after scaffolding.

**Testing.** The 40-note vault passed full local validation with zero errors or warnings, all ten validator tests passed, and the first hosted check passed on `acc560e`. Earlier isolated Git checks verified source-change warnings. Word render and table-of-contents checks completed for both revised documents. Guest, matcher, end-to-end app and model testing remain pending. See [[Testing Strategy]] and [[Progress Log]].

**Next session.** Start with [[Project Context]], then follow [[Pending Tasks]] and [[Documentation Governance]]. Update this note at the end of a significant session with completed work, active work, priorities, unresolved bugs, decisions, changed paths, observed tests and the next action.
