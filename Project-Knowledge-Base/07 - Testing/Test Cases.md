---
status: in-progress
last-updated: 2026-12-17
tags:
  - sigmaassure
  - testing
  - acceptance
---

# Test Cases

## 2026-12-17 · Windows presentation test menu and workspace startup

- Opened [Start-SDS-Tests.cmd](../../Code/Start-SDS-Tests.cmd) through Windows Command Prompt. Verified the formal comparison, Chainsaw, Lab evidence and deterministic timeout shortcuts, a single test selected from a module, and invalid menu input. The timeout option verified an Unresolved result with timed-out checks and no example event. The full suite passed all 67 methods in 38.438 seconds. Runs used temporary test databases. The historical 57-of-58 rehearsal remains a separate result.
- Reproduced the old default launcher's Windows 10048 bind error with a healthy workspace already on port 8000. The updated launcher opened that workspace. A fresh server on a disposable port served both health and HTML before the browser-opening callback. An occupied port without SigmaAssure returned an actionable error. An invalid Windows launcher argument kept the console open at the pause prompt.

## 2026-12-17 · Compare the same event against both rules

- Chromium displayed only the three pair results for Inventory (two paths) versus Downloads or Notes. The Program Files example matched left only, the Downloads example matched both, and the Notes example matched right only. Each card displayed the shared example's `Image` and the two rule outcomes.
- Verified the derived right-only example for a proven empty left rule in Dark mode at 390 px, the Unsupported diagnostic, and an actual timeout from a 1 ms API budget. The production build passed. This presentation change keeps the solver contracts for FR-02.3–FR-02.5.

## 2026-12-17 · Formal comparison explanations

- FR-02.4 and FR-02.5. Chromium compared the user-reported Vshadow rule against the bundled Downloads or Notes rule. It showed Overlap and explained all three regions. The shared example independently satisfied the two left-side conditions and one right-side condition. Verified the example field disclosure, a proven empty rule and its derived regions at 390 px in Dark mode, Unsupported, and an actual timeout using a 1 ms total test request. Prior evidence still loads via the API without condition checks.
- The API tests verify decisive OR and AND branches, a negated condition, field checks for both sides, empty-region evidence, and persisted comparisons after an edit and restart. The production frontend build and all 67 backend tests passed.

## 2026-12-17 · Demo pairs and run screens

- Playwright opened the current workspace in Chromium, expanded the Library counts, navigated to both run pages from the sidebar in one session, ran the built-in fixture and compared the overlap pair in Light and Dark. All three populated Venn regions used distinct fills in both themes.
- Posted each [demo pair](<Feature Map and Manual Test Guide.md#verified-demo-pairs>) to the default local API. The observed elapsed times, including HTTP and persistence, were 2.73 s for Equivalent, 3.11 s for Left contains Right, 2.93 s for Right contains Left, 3.11 s for Overlap, 2.17 s for Disjoint, 2.44 s for Left empty, 1.83 s for Right empty, 0.046 s for Both empty and 0.043 s for Unsupported (word boundary). At 1 ms total, the overlap pair returned Unresolved in 0.021 s, with both individual rule checks timing out. These are local measurements under the current profile.
- The Library returned 1,191 loaded (1,104 directly and 87 via compatibility), one skipped and zero errors. Ten latest revisions were unchecked after importing the eight demo rules. One previously assessed corpus rule had a new active revision. The historical pinned corpus measurement remains 1,192 of 1,193.
- Two completed M03 pairs imported successfully (HTTP 200 on the existing pair and 201 on the second). Both report and EVTX downloads matched the originals byte for byte. Swapping the EVTX between the reports returned HTTP 422. The Windows exporter selected two Process Create records per run. The pinned matcher loaded the marker rule and found one hit in each derived file. The same fixture endpoint supplied two synthetic events, with two hits for the broad inventory rule and one for the Downloads-only rule. Both real capture scans retain **Unattributed** status. The verification covers the local run screens and bounded matcher flow. FR-04 attribution, behavioral oracle and controlled experiment acceptance remain open.
- Chromium also reimported one original pair using the Lab runs file inputs and ran its derived JSON through the Detection runs upload form. It displayed **1 of 2 events matched**. The production frontend build, ten validator tests and all 66 backend tests passed on the final run. The first backend run passed 65 of 66 because the existing Base64 offset fixture exhausted its 4,000 ms budget. The fixture passed the isolated retry at the same budget. See KI-09 in [[Known Issues]].

## 2026-12-17 · Chainsaw modifier compatibility rerun

Checked all 1,193 rules from the pinned SigmaHQ commit `97a340da810a1dc0a0f937caf462c912a9923528`. Verified the saved source hashes against the manifest and reused the Chainsaw 2.16.5 binary, Sysmon mapping and two-event probe from the original inventory. The v3 fingerprint is `609dd481c2099e8dca4c394dfbfb9dff423f792028d69c11b9e8ec8c4d78fe9f`.

| Prior result | Rules | Rerun result |
| --- | ---: | --- |
| Loaded directly | 1,105 | Loaded directly |
| Unsupported `windash` | 82 | Loaded via compatibility |
| Unsupported `i` on `re\|i` | 5 | Loaded via compatibility |
| Unsupported `fieldref` | 1 | Skipped |

The single remainder is `proc_creation_win_susp_cross_user_process_spawn.yml`. The local `sigmaassure-chainsaw-final.json` report has SHA-256 `b735c7bbb99d59116fcf859bc99913976344ec1cfad93ea8e0205d42bbff4770`. Confirmed the original and new states for every path and linked the measured results to the same revision IDs and source hashes in the default database. The separate 2.18.1 check on the 88 original rejects also loaded 87, with the same field reference rejection. Its source expands dash positions beyond the pySigma modifier's scope. See ADR-030 and the [2.18.1 Sigma converter](https://github.com/WithSecureOpenSource/chainsaw/blob/v2.18.1/src/rule/sigma.rs).

Backend tests verified all five dash spellings, a negative case for internal dash substitution, two same-field conjunctive selectors, case-insensitive regex, original and adapted input digests, and the explicit field reference rejection. Chrome verified **Loaded via compatibility** for the command directory rule and **Skipped** for the cross-user process rule. Both normal previews served the v3 matcher profile. The production frontend build, 65 backend tests and 10 documentation tests passed.

## 2026-12-17 · Rule comparison Venn diagram

Chrome verified the Venn diagram with an overlap result from the WSL and Xwizard pair (comparison 9df0a775-5173-4c69-a820-fb89ec960add) and a live equivalent result (comparison e2cfc3d4-0944-4f4b-ac4d-d8317780f615). In controlled browser responses at 390 px, a timed-out region and a region without a recorded check had distinct labels, the proven empty left rule yielded two empty regions, and an unsupported comparison displayed its diagnostic. Inspected the Light and Dark diagrams and confirmed the responsive layout. Both regular previews served the updated build. The production build, 62 backend tests and 10 documentation tests passed.

## 2026-12-17 · Formal regex v2 verification

The read-only census of the default library's 1,194 active revisions found 1,169 translatable under v2, up from 1,130 under v1. Thirty-nine of the 42 previously regex-rejected revisions now translate. The first rejection reason for the remaining 25 was 19 string-domain limits, three regex constructs, two complexity limits and one field outside the domain. Translation is separate from solver completion.

Chrome verified Windows Binary Executed From WSL against Xwizard.EXE Execution From Non-Default Location under v2, with **Overlap** and independently confirmed witnesses in all three regions (comparison 0aba52cc-a3e6-496a-a68c-1887b838ee7a). The WSL comparison with COM Object Execution via Xwizard.EXE reached Z3 and remained unresolved after timeouts, with a confirmed **Left only** witness (comparison 88acf8da-fffe-4416-b777-e32c0f48e2fd). The earlier Xwizard v1 result retained its original recorded profile. Both new comparisons used an isolated copy of the default library and 15 seconds per check.

The production build, all 62 backend tests and all 10 documentation tests passed. Both local previews reported v2 after restarting against their existing libraries. The default preview still retrieved the original v1 comparison evidence.

## 2026-12-17 · Recover the default preview after a solver API change

Port 8000 reproduced HTTP 422 for the 15-second per-query request while the running Uvicorn served its earlier request schema. The default database had no active detection runs. Restarted only the default preview with `Code/Start-SigmaAssure.cmd` and its existing SQLite library.

On port 8000, Chrome repeated Lab Inventory From Downloads v1 against COM Object Execution via Xwizard.EXE v1. The request returned HTTP 201 and recorded `formal_regex` against the right revision under a 15,000 ms per-query budget (comparison 21b6bd49-d6bc-4c69-8002-8cfa8e4f6796). Comparing Lab Inventory From Downloads v1 with itself also returned HTTP 201 and showed **Equivalent** with both exclusive regions empty (comparison 3e157b06-fb18-4ddf-a448-f606df5043cc).

The subsequent Windows Binary Executed From WSL v1 versus COM Object Execution via Xwizard.EXE v1 comparison also recorded a 15,000 ms per-query budget. Both revisions returned the raw regex diagnostic and the verdict was **Unsupported** (comparison prefix 7dc74b9a).

## 2026-12-17 · Independent 15-second solver budgets

Chrome reran Whoami Output against Groups Discovery using the saved revision IDs from the presentation library. The Studio request and retrieved evidence identified 15,000 ms per query. **Both rules** timed out after 15,003.15 ms. **Left only** and **Right only** each returned a model, in 1,716.71 ms and 1,023.40 ms respectively. The overall relationship was unresolved (comparison 8c7338a6-cbcf-43da-940f-18dc68b33ba7, isolated preview at port 8772). The earlier 5,000 ms comparison still loaded as a total-budget record. The independent-budget regression tests cover later checks after an individual timeout, evidence retrieval and rejection of a per-query budget above 15,000 ms.

The production build, ten documentation tests and 60 backend tests passed on the final run. The first backend run passed 59 of 60. The existing Base64 offset fixture timed out under its 4,000 ms total budget, then passed at the same budget on rerun. See KI-09 in [[Known Issues]].

## 2026-12-17 · Studio formal comparisons with a 5-second budget

Compared ten saved pairs at 1,800 ms and 5,000 ms in an isolated copy of the presentation library. The inputs were four semantic fixtures and six saved comparisons from the preview library. At 1,800 ms, three resolved, six were unresolved and one was unsupported. At 5,000 ms, five resolved, four were unresolved and the regex pair was unsupported. The windash and Base64 offset fixtures changed from unresolved to left contains right. The Xwizard rule and its copy were equivalent at both budgets.

Chrome confirmed the Studio POST sends 5,000 ms. The Xwizard case showed **Both rules** has a model and both exclusive regions empty (comparison 55a82288-1668-4f1d-8fe7-793636544235). The Whoami Output versus Groups Discovery case timed out at **Both rules** after 4,396.05 ms. Left only and Right only each showed 0 ms because the deadline had expired (comparison 27df0029-6527-4d76-9e14-2d524343ad8e). In the API run, Parent Anomaly versus Execution From High Privilege Process found a shared model at 5 seconds and exhausted the budget at **Left only** (comparison 7fc452b1-e5cd-4ddc-9604-e9de48a8cb27). See [[Frontend Architecture]] and KI-09 in [[Known Issues]].

The production build, all 58 backend tests and all 10 documentation tests passed in this run.

## 2026-12-17 · Evaluation PowerPoint verification

Reopened the editable release in PowerPoint and inspected all 19 slides at 1920 × 1080 and in native Slide Show. All ten diagram embeds match SDS 1.2 byte for byte. Slide 7 keeps both full originals embedded and trims the redundant side notes in view. The 1,410 × 980 Overview on slide 17 matches the viewer byte for byte and has no crop. Checked picture proportions, figure references, slide numbers, 19 presenter notes and the relative viewer targets on 7, 12 and 17. Edited cells on slides 4, 14 and 18 and reopened the saved scratch copy to confirm that the tables remain native.

A new `Start-SDS-Demo.cmd --check` run returned all three loopback workspaces from temporary copies. The slide notes follow the documented order and allocate 70 seconds per presenter. The application results below remain the evidence for the walkthrough. Classroom projection and the official group slot remain for team confirmation. See [[Session Handover]].

## 2026-12-17 · Presentation rehearsal

From `Code/`, ran `backend/.venv/Scripts/python -B -m unittest discover -s backend/tests -v` twice, each with a separate temporary `SIGMAASSURE_DB`. Both runs passed 57 of 58 methods (27.653 s and 53.383 s). The Base64 offset example in `test_semantic_fixtures_agree_with_finite_evaluator` exceeded the 4,000 ms budget. Its relation was unresolved. In isolation, a 20 s diagnostic produced the expected containment in 7.361 s and passed the finite and witness checks. No test or product limit changed. The earlier 58/58 result still describes the SDS run. See [[Known Issues]] KI-09.

Opened the three temporary demo workspaces in Chrome. The full Overview showed 1,203 rules, 1,194 profile ready and nine outside. Comparing revisions 2 and 1 in Rule Studio returned **Equivalent** with both exclusive regions empty. The synthetic lab report showed all four checks passing. The synthetic detection run kept event 1 and lost event 2. No live guest trial took place. Tested full screen, zoom and navigation in the companion viewer over loopback. The browser reported zero console errors. Verified all four embedded screen captures and ten diagrams against the original images and checked the slide references, including two entries for slide 7. See [[Development Setup]].

## 2026-12-16 · SDS rehearsal

Ran `Start-SDS-Demo.cmd --check` on the three SDS snapshots. Each copy served the UI, health endpoint and selected record. The first lookup found a deleted copy as well as the live rule. Filtering by exact title, revision and active status fixed the ambiguity. The original SHA-256 hashes stayed unchanged. Separate checks rejected absent snapshots and a missing second exhibit, verified three distinct loopback URLs with browser opening mocked and confirmed shutdown and temporary directory cleanup.

Opened the three printed URLs in an isolated Chrome session with Playwright. Rule Studio showed the high-to-low edit between revisions 1 and 2. The first Z3 comparison timed out on the right predicate. A retry at the same 1,800 ms budget returned **Equivalent** and two empty exclusive regions. The synthetic lab record showed passing file and rollback checks. The recorded comparison showed one retained and one lost event. Chrome reported zero console errors on all three tabs. Closed the test browser and stopped the launcher. No Windows guest was started. See [[Development Setup]] and [[Known Issues]] KI-09.

## 2026-12-16 · Directory migration

From `Code/`, the 58 backend test methods passed in 25.611 seconds on an isolated test path. All 10 documentation tests passed. The pinned matcher verified successfully. The TypeScript and Vite build and the offline controller checks passed. The launcher rejected an unknown mode. On both ports the health route returned profile v4, the HTML and JavaScript loaded and the rule count matched SQLite. The standard and preview databases retained the original SHA-256 values. The checks used both local libraries. No guest was started. See [[Development Setup]] and [[Current Project State]].

## 2026-12-13 · SDS 1.0 verification carried forward to 1.1 and 1.2

Application snapshot `b426b1b` with SQLite schema 11. The figure and evidence references below apply to SDS 1.1 and 1.2. SDS 1.0 used Chapter 8 for the captures, Chapter 9 for testing and Appendix G for the evidence register. The same observations support all three versions. See [[Testing Strategy]] for the scope of each comparison and [[Session Handover]] for the report location.

| Check | Expected behavior | Evidence observed |
| --- | --- | --- |
| Backend regression | Discover and run the application tests on an isolated database | `python -B -m unittest discover -s backend/tests -v` passed 58 of 58 methods in 26.308 s. The earlier 57/58 and intermittent timeouts remain recorded under KI-09 in [[Known Issues]]. |
| T01, Chrome mixed folder | One valid source, one unsupported platform and one malformed source produce distinct outcomes | A separate database recorded one pass, one outside profile and one failed item. The import indicator reached 100%. See Figure 4.3. |
| T09, formal comparison | A severity-only edit leaves the supported predicate unchanged | The saved source diff showed high to low. Query `8f3ed07b` returned Equivalent for the two revisions with both exclusive regions empty. Figures 4.9 and 4.10. |
| T10, controller | The offline checks enforce the transport pilot constraints | `lab/m03/test-controller.ps1` passed offline. The two original guest runs remain operator reports at `802db9a`. No guest qualification was performed for the SDS. |
| T11, standalone matcher | Replaying each exact source and event document should reproduce the stored record identities and JSON output hash | Three direct Chainsaw 2.16.5 executions per revision matched the recorded outputs of run `38e78f36-3707-4959-b4a8-1bbfc5c4a986` in all six checks. Version 1 matched records 1 and 2. Version 2 matched only 1. See the [synthetic inputs and measurements](../../Reports/Verification/SDS-offline-reference.json). |

T11 reuses [the two synthetic events](../../Code/fixtures/matcher/sysmon-process-create.json) and [the pinned mapping](../../Code/fixtures/matcher/sysmon-process-create.yml). Verify the executable, mapping, event and source digests first. Run each recorded source separately with the saved arguments. Compare the complete output document to each original input row and verify the stdout digest. Timing is descriptive. The case uses one rule at a time and has no live guest or comparison library.

Appendix F identifies the [backend test transcript](../../Reports/Verification/SDS-qa.txt) and [controller check transcript](../../Reports/Verification/SDS-controller.txt) by digest. The parser diagnostic in lines 26–29 of the backend transcript comes from an intentionally incomplete pattern. The assertion passed. Keep those bytes and the historical results intact.

Baseline tests VT-01–VT-21 are listed in SRS Appendix D. The table records the formal extension cases. The sections below record completed slices and historical evidence. Add evidence IDs, run dates, tool versions and actual outcome in the test ledger once executable tests exist.

| ID | Trigger | Expected observable result |
| --- | --- | --- |
| VT-22 | Create, import, duplicate and edit a local rule | Revision history resolves to original bytes and provenance. A duplicate receives a distinct identity. |
| VT-23 | Invalid YAML, unsupported modifier and absent ATT&CK identifier | Each receives a specific diagnostic. A supported condition renders with the parsed precedence. |
| VT-24 | Expected hit, expected quiet case, skipped target and subsequent edit | Show per-case outcomes and evidence. Only a resolved pass validates the tested revision. |
| VT-25 | Valid structured response, unsupported field, service unavailable | Only schema-admitted output becomes an editable draft. Manual authoring remains available. |
| VT-26 | Identical saved events with current and proposed libraries | Report gain, loss, overlap, unwanted alert and unresolved case with explicit counts and records. |
| VT-27 | Saved raw field present under two different mappings | Identify mapping impact separately from raw field presence. Link each verified alert change. |
| VT-28 | Paired benign recordings from two Sysmon configurations | Report observed field differences and resolved rule changes. Mixed inputs or missing attributable events yield an inconclusive comparison. |

Prioritize an end-to-end harmless file or process fixture, negative gates for missing telemetry and skipped rules, and read-only replay before expanding the benchmark. Do not count these proposed examples as results. See [[Testing Strategy]], [[Functional Requirements]] and [[Change Assessment]].

## First rule import checks

[API integration tests](../../Code/backend/tests/test_rule_import.py) exercise the import parts of VT-22 and VT-23. Verified cases include non-persistent preview, exact-content retries, changed snapshots, persistent source, malformed YAML, unresolved selector names, explicit exclusions, invalid filenames and upload limits. This was the import-only baseline for VT-22 and VT-23.

## Studio authoring and upstream import checks

[Revision integration tests](../../Code/backend/tests/test_rule_revisions.py) exercise validated creation, immutable editing, version listing, exact retries, stale and concurrent saves, and migration of an existing import with its original UUID, source bytes and validation. The Chrome smoke tests covered the save gate, invalidation of an earlier preview after editing, source comparison across three revisions, persistence after reload, and a conflicting save that kept the draft and refreshed the inspector. The 390 px view kept horizontal scrolling within the comparison.

The Chrome import run verified these sources. The SigmaHQ commit was `97a340da810a1dc0a0f937caf462c912a9923528`. The upstream files were used as local verification inputs.

| Source | Structural outcome | Project profile verdict |
| --- | --- | --- |
| [Lab Inventory From Downloads](../../Code/fixtures/rules/lab-inventory-downloads.yml) | YAML and Sigma passed | Profile ready |
| [Security Privileges Enumeration Via Whoami.EXE](https://github.com/SigmaHQ/sigma/blob/97a340da810a1dc0a0f937caf462c912a9923528/rules/windows/process_creation/proc_creation_win_whoami_priv_discovery.yml) | YAML and Sigma passed | Profile ready |
| [Whoami.EXE Execution Anomaly](https://github.com/SigmaHQ/sigma/blob/97a340da810a1dc0a0f937caf462c912a9923528/rules/windows/process_creation/proc_creation_win_whoami_parent_anomaly.yml) | YAML and Sigma passed | Outside profile for its null-valued selector |

These checks cover the import, edit, and versioning parts of VT-22 and the YAML/Sigma/profile portions of VT-23. Later checks on this page cover duplication, Boolean conditions, field mapping and ATT&CK tags. Formal VT-24 remains open.

## Historical instructor demo verification

The synthetic feature was retired by ADR-011. This evidence records the previous product state.

**2026-12-11 · VT-24 fixture rehearsal.** [Replay integration tests](https://github.com/IamAhmadHabib/SigmaAssure/blob/ccd930bb7caa0c0dd8257721ef1a158b75223914/backend/tests/test_replay_demo.py) ran with evaluator `fixture-replay-v1` on [lab-inventory-v1](https://github.com/IamAhmadHabib/SigmaAssure/blob/ccd930bb7caa0c0dd8257721ef1a158b75223914/fixtures/replay/lab-inventory-v1.json), SHA-256 `678fa509964bcb25430fb8b4983572a0aab720558afef739f81c549bfa49ec27`. Revision 1 matched both events and passed one of two cases. Revision 2 matched Downloads and left Program Files quiet, passing two of two. The tests also verified old saved revision identity, explicit missing-revision errors, missing-field and outside-profile inconclusive outcomes, and library activity counting a rule once across revisions. Full VT-24 still requires pinned Chainsaw and recorded artifacts.

The backend suite passed all 20 tests and the frontend production build passed. Chrome verified the empty library, sample validation and import, a chart legend driving the table filter, both replay verdicts, stale results clearing after changing revision, source diff and event inspection, saved Studio reload, and an inconclusive replay. Dated test-library records produced four UTC activity buckets with the expected counts. Both workspaces fit at 320, 390, 768 and 1440 px. The session captured desktop and mobile screenshots as `rule-library.png`, `rule-studio.png`, `rule-library-mobile.png` and `rule-studio-mobile.png` in its local Playwright output.

## Chrome regression for preview alignment and the redesigned workspace

**2026-12-11.** Chrome reproduced a 404 for `/api/replay/demo` on port 8766 before the preview restart. With the new bundle and the old API still running, the Library showed activity as unavailable and the Studio showed the restart message. API calls for a saved rule and its YAML still succeeded. No replay request or console error occurred in that fallback check.

The fixture replay integration suite checks the live capability and cache policy. Twenty-one backend integration tests and the production frontend build passed. Chrome used an isolated library of 21 synthetic records across 14 UTC dates. It verified both date ranges and day selection, coverage filters, search, pagination and the validation profile. It uploaded the three files listed above, blocked invalid authoring, saved and compared revisions, reopened a saved Studio route, and checked passed, failed and inconclusive fixture outcomes and event fields. The Library and Studio fit at 320, 390, 768 and 1440 px. The browser recorded zero failed requests and zero console errors. Local evidence includes `rule-library-desktop.png`, `rule-studio-desktop.png`, `revision-comparison.png` and mobile captures.

Chrome 153 also verified the final build on the two running previews at ports 8000 and 8766. Each showed 14 UTC activity buckets, both replay calls returned HTTP 200, and the comparison showed one of two cases passing in revision 1 and both passing in revision 2. Both previews had zero failed requests and zero console errors during this check.

## Graphite workspace and source review checks

**2026-12-11 · VT-22 and VT-23.** [Rule organization integration tests](../../Code/backend/tests/test_rule_organization.py) verified stars without revision changes, filters before pagination, invalid inputs, an exact duplication retry, rejection of a reused key from another revision, parent provenance, a parsed Boolean precedence example and explicit unsupported condition output. The previous replay routes are absent from the API contract. The backend suite passed all 21 tests, including legacy schema migration, stale and concurrent saves, import validation and the new organization checks.

Chrome verified both chart periods and drill-downs, combined filters and pagination, saved view and starred rule persistence, JSON selection export, the keyboard command palette, YAML diff, validation-gated editing and exact parent revision links. Screens fit at 320, 390, 768 and 1440 px. The final diff test verified rose and gray gutters. The local Playwright screenshots are `sigmaassure-red-overview.png`, `sigmaassure-red-library.png`, `sigmaassure-red-studio.png`, `sigmaassure-red-diff.png` and `sigmaassure-red-mobile.png`. Screenshots and downloads use the isolated synthetic QA library.

Both local previews serve the updated API and frontend. A backup comparison confirmed that schema 3 preserved three saved revision identities and hashes on port 8000 and seven on port 8766. See [[Development Setup]] and [[Database Design]].

## Navigation and theme checks

**2026-12-11 · ADR-012.** Chrome verified the light and dark themes on ports 8000 and 8766. A keyboard-activated switch changed the workspace and browser theme color. Both choices survived reload. The active highlight followed navigation without a decorative stripe, keyboard focus remained visible, and Overview and Library fit at 390 px. The YAML editor and revision comparison displayed both palettes. Measured text contrast was 11.94:1 in dark and 11.70:1 in light for active navigation, with 7.03:1 on the primary action in both. The production build and all 21 backend tests passed.

**2026-12-11 · ADR-013.** Chrome verified Light on ports 8000 and 8766 with an empty or invalid preference and a dark system setting. Both explicit choices survived reload. On port 8000, the static page used Light with JavaScript disabled. Blocking preference storage let the header switch work for the current page and the next load fell back to Light. Both previews rendered the requested Dark colors, keyboard focus, Overview charts, and the 390 px Overview and Library layouts. On port 8766, both palettes rendered the YAML editor and revision diff. Primary action contrast measured 6.40:1 in Light and 5.77:1 in Dark. Active navigation measured 12.95:1 and 13.10:1 respectively.

## Field mapping and ATT&CK diagnostics

**2026-12-11 · VT-23.** The [API regression suite](../../Code/backend/tests/test_rule_review.py) verified shared fields across selectors, OR alternatives, Sysmon header and EventData paths, casing hints, custom fields, keyword selectors and an unrelated log source. The pinned Enterprise ATT&CK 20.1 cases covered active, revoked, deprecated, unknown, misformatted and unchecked tags. Additional checks used malformed YAML and a malformed tag list, confirmed that advisory findings allow a structurally valid save, and compared the report for two immutable revisions. All 26 backend tests passed.

Chrome 153 uploaded the three rules listed in the earlier import checks into an isolated database. It blocked an invalid draft, reported one of two fields mapped and an unknown tag in revision 1, saved corrections, and showed two of two fields mapped in revision 2. Conditions and the YAML diff remained available. Light and Dark screenshots and layout checks at 320, 390, 768 and 1440 px passed. Both real local previews returned HTTP 200 for the saved sample review. Each browser run recorded zero failed requests and zero console errors. Field presence on captured guest events remains to be verified.

## Library selection and deletion

**2026-12-11 · ADR-015.** [Deletion integration tests](../../Code/backend/tests/test_rule_deletion.py) verified atomic removal, idempotent retry, exclusion from active views and activity, retained source links, rejection of edits and new duplicates after removal, and restoration by exact reimport. A stale item blocks the entire selection. All 29 backend tests and the frontend production build passed.

Chrome 153 used an isolated library to exercise imports, authoring, validation, conditions, revision diff and duplication, saved filters, JSON export, chart navigation and palette search. It checked that Delete and Export appear for checked rows, Cancel and Escape preserve the rule, and one or multiple selected rules can be deleted. It verified both yellow star styles, reload persistence, read-only source links and exact reimport at viewport widths from 320 to 1440 px. The run recorded zero browser or request failures. Both local previews also passed selection and Cancel checks on their existing libraries. Their verified backups and pre/post snapshots show that schema 4 retained five revisions at 8000 and seven at 8766. See [[Feature Map and Manual Test Guide]].

## M01 SigmaHQ folder import

**2026-12-11 · FR-01.1–01.5 and ADR-016.** The [corpus API regression tests](../../Code/backend/tests/test_corpus_import.py) checked the 24-file limit, malformed batch rejection, path validation, independent YAML, Sigma and profile outcomes, metadata, BOM and CRLF byte preservation, pagination, restart persistence and idempotent retries after later edits. All 32 backend tests and the frontend production build passed.

| Chrome 153 fixture | Passed | Outside profile | Failed |
| --- | ---: | ---: | ---: |
| Pinned SigmaHQ Windows process-creation directory | 698 | 495 | 0 |
| Mixed local tree with nested YAML | 1 | 1 | 3 |

The official input was the [Windows process-creation subtree](https://github.com/SigmaHQ/sigma/tree/97a340da810a1dc0a0f937caf462c912a9923528/rules/windows/process_creation) from commit `97a340da810a1dc0a0f937caf462c912a9923528`. The [upstream ZIP](https://codeload.github.com/SigmaHQ/sigma/zip/97a340da810a1dc0a0f937caf462c912a9923528) had SHA-256 `36b5765bc9a5199d5977144e7215286f80ccdddbe595e38343c684ad52ae48d2`. The Chrome run paused at 24 files and resumed to 1,193. It verified filters, search, 20-row pagination, expandable diagnostics, download, and revision 1 links. Every downloaded official source hash matched its original file.

The mixed test used the bundled lab rule, its `file_event` variant, malformed YAML, invalid UTF-8 and an oversized file. The latter two were skipped and reported individually. One README was ignored. Retrying the mixed folder found the three saved sources and kept the isolated Library at 1,196 rules. The dialog fit 1440 px and 390 px. Browser runs recorded zero request and console failures. Use [[Feature Map and Manual Test Guide]] for reproduction.

Both regular previews passed non-mutating Chrome checks on the new and single-file dialogs, with Light on 8000 and Dark on 8766. Verified local backups and SQLite checks confirmed that schema 5 preserved the five revisions on 8000 and seven on 8766. One rule-level star differed from the earlier 8000 backup and the running Library retained its current value. The upstream and mixed fixtures were written to the isolated QA database. See [[Database Design]].

## M01 v2 reimport and workspace controls

**2026-12-11 · ADR-017 and ADR-018.** In Chrome 153, reimported the same 1,193 files from the pinned SigmaHQ process-creation subtree above. Every file reused its original rule and revision. All 128 remaining exclusions had modifier diagnostics.

| Profile | Passed | Outside profile | Failed |
| --- | ---: | ---: | ---: |
| `windows-process-creation-v1` | 698 | 495 | 0 |
| `windows-process-creation-v2` | 1,065 | 128 | 0 |
| Change | +367 | −367 | 0 |

Chrome verified the progress bar from zero through a paused first batch at 24 files to 100%, and a 390 px viewport. It paged the full 1,196-rule Studio picker, found a previously excluded rule by filename and Sigma ID, and checked current and at-save validation plus Conditions. It verified the Overview controls and removed a saved view from both its active page and another page. From the unfiltered test Library it expanded a page selection to all 1,196 rules, canceled once, then deleted in one request. Existing revision links retained the YAML and hash. The main browser run reported zero console or request failures. Reproduction steps are in [[Feature Map and Manual Test Guide]].

All 35 backend tests and the production build passed. [Profile upgrade tests](../../Code/backend/tests/test_profile_upgrade.py) checked allowed and excluded selector shapes, persistence of saved validation, repeat startup and exact reimport. [Deletion tests](../../Code/backend/tests/test_rule_deletion.py) checked that an added rule or edited head invalidates a whole-library confirmation and that successful deletion retains history. Chrome also checked that a count mismatch during confirmation blocks deletion and allows a fresh selection. These results describe static intake and the rule workspace. Matcher semantics and benchmark runs remain in [[Pending Tasks]].

The same-corpus report comparison matched all 1,193 paths, hashes, rule UUIDs and revision UUIDs between v1 and v2. On the regular previews, schema 6 preserved all rows in the rule, revision and corpus-source tables. Port 8766 retained 3,164 active rules, 3,167 saved revisions and 4,355 source records. Port 8000 retained five active rules and five revisions. The larger one-time migration took longer than the initial 70-second readiness window and finished successfully. Read-only Chrome checks verified Studio search on both ports and paging and whole-library Cancel on 8766. See [[Database Design]] and [[Development Setup]].

## M01 v3 reimport

**2026-12-11 · FR-01.3 and ADR-019.** Chrome 153 reimported the same 1,193 files from the pinned [SigmaHQ Windows process-creation subtree](https://github.com/SigmaHQ/sigma/tree/97a340da810a1dc0a0f937caf462c912a9923528/rules/windows/process_creation) in a disposable copy of the original rule library. All 50 folder requests succeeded. The report reached 100%, showed the five remaining diagnostics and exported JSON. Studio displayed positive sample rules' new selector keys and preserved their validation at save. Chrome reported zero errors.

| Profile | Passed | Outside profile | Failed |
| --- | ---: | ---: | ---: |
| `windows-process-creation-v2` | 1,065 | 128 | 0 |
| `windows-process-creation-v3` | 1,188 | 5 | 0 |

All 1,193 relative paths, source SHA-256 values, rule UUIDs and revision UUIDs matched across exports. Of the 123 rules promoted, 80 required only `contains|windash`, 41 required only regex, and two required both. The five remaining files have four `base64offset|contains` and one `fieldref` diagnostics. [Profile regression tests](../../Code/backend/tests/test_profile_upgrade.py) covered admitted and excluded chains, malformed regex, saved validation and reimport identity. These are static eligibility results. See [[Feature Map and Manual Test Guide]] and [[Pending Tasks]].

All 36 backend tests, the production build and 10 vault tests passed. Backup comparisons across the two regular preview restarts preserved the rule, revision, provenance and v2 assessment tables. The port 8766 preview still had 1,193 active rules and displayed 1,188 eligible and five needing attention in Chrome. Port 8000 continued to serve its five active rules.

## M01 v4 reimport

**2026-12-11 · FR-01.3 and ADR-020.** Chrome 153 reimported all 1,193 files from the [same pinned SigmaHQ Windows process-creation subtree](https://github.com/SigmaHQ/sigma/tree/97a340da810a1dc0a0f937caf462c912a9923528/rules/windows/process_creation) using a disposable copy of the v3 QA database. All 50 requests succeeded. The import reached 100%, showed an empty **Outside profile** filter and exported `official-profile-v4.json`. Chrome reported zero errors.

| Profile | Passed | Outside profile | Failed |
| --- | ---: | ---: | ---: |
| `windows-process-creation-v3` | 1,188 | 5 | 0 |
| `windows-process-creation-v4` | 1,193 | 0 | 0 |

The four files using `base64offset|contains` and the one using `fieldref` all moved from excluded to eligible. Studio showed their selector keys in Conditions and retained the validation recorded at save. All 1,193 paths, SHA-256 values, rule UUIDs and revision UUIDs matched the v3 report. The exported v4 report SHA-256 is `f07ea47a7396fceb1d2e7e082ed0c6a2890b0b1c63e801b7f4adf50c131cab6a`. The [profile regression tests](../../Code/backend/tests/test_profile_upgrade.py) cover the exact new chains, invalid wildcard input, excluded neighbors and history preservation. These results measure static eligibility for the pinned folder. See [[Feature Map and Manual Test Guide]] and [[Pending Tasks]].

All 36 backend tests, the production build and 10 vault tests passed. The two preview restarts preserved saved rules, revisions, source provenance and earlier assessments against their backups. The port 8766 preview had 1,194 active rules of its own and all passed v4. Port 8000 kept its five eligible rules.

## Reference-led workspace verification

**2026-12-11 · VT-22, VT-23 and FR-11.1.** Chrome 153 exercised Light and Dark against a schema 7 copy of the pinned-corpus workspace. Tested file upload, authoring, rejected an invalid YAML save, edited and compared two revisions, collapsed unchanged lines and checked selection controls, yellow stars and saved-view removal. Checked 7-, 14- and 30-day activity, the high-or-critical drill-down, combined platform, Sigma status and ATT&CK facets, and numbered pagination. Verified Dark persistence after reload.

The YAML pane showed the saved revision and Properties. The Windows logo rendered in both themes with a single accessible text label. Validation and condition data loaded when their dedicated tabs opened. Selecting a graph node focused its corresponding source selector. Overview, Library and Studio fit 390 and 768 px viewports. Desktop checks used 1,440 px. Chrome reported zero console or failed request errors. See [[Feature Map and Manual Test Guide]] and [[Frontend Architecture]].

All 37 backend tests and the production frontend build passed. The [catalog metadata regression](../../Code/backend/tests/test_rule_organization.py) covered latest-revision filters, preserved old revision metadata, global severity and the activity window. Schema 7 preserved the complete rule, revision, provenance and assessment fingerprints on both previews. Port 8000 produced five derived rows and port 8766 produced 3,171. Read-only Chrome checks on both ports showed five and 1,194 active rules respectively. Local screenshots include `live-overview-light.png`, `live-overview-dark.png`, `live-studio-light.png`, `windows-platform-dark.png` and `live-conditions-light.png`. See [[Database Design]] and [[Session Handover]].

## M01 pinned-source and dynamic acceptance

**2026-12-11 · FR-01.1–FR-01.5 and VT-01.** Chrome 153 verified and reimported all 1,193 files in the [pinned SigmaHQ subtree](https://github.com/SigmaHQ/sigma/tree/97a340da810a1dc0a0f937caf462c912a9923528/rules/windows/process_creation). Its manifest came from Git tree `aa3bf8f092ecdc284243df20580f3a0d887bf102` and hashes to `fc758805826d914646989e19f2ed32feb760602509c09d9beb22791a523c060c`. All files matched their v4 export source hash, rule UUID and original revision UUID. Chrome completed 50 import batches and 50 matcher batches with zero browser errors. Pause and resume worked in both stages.

| Recorded result | Count |
| --- | ---: |
| Static profile passed | 1,193 |
| Static profile outside or failed | 0 |
| Chainsaw loaded | 1,105 |
| Chainsaw parser skipped | 88 |
| Matcher execution errors or unchecked | 0 |

Chainsaw 2.16.5 returned these lint reasons for the skipped revisions. It reported unsupported `windash` for 82, unsupported regex flag `i` for five and unsupported `fieldref` for one. The [synthetic JSON fixture](../../Code/fixtures/matcher/sysmon-process-create.json) and [mapping](../../Code/fixtures/matcher/sysmon-process-create.yml) are pinned in the report. The exported evidence is `m01-sigmahq-verified-matcher-report.json` with SHA-256 `9aab948e3b732cf4bbebcf7e5cf650be8b9951eebd8962b0aa5da6aba7599aec`. This verifies source provenance and matcher load under the recorded probe profile.

The changed selection returned one matching file, 1,191 missing files, one unexpected file and one mismatched hash. Chrome made no import writes for that selection. The six-file mixed fixture produced two static passes, two outside profile and two failures. Of five saved revisions, three loaded and two skipped. One statically excluded rule loaded, one revision loaded with zero fixture hits, and the malformed and Linux rules had different skip codes. The unreadable file kept its encoding diagnostic without a saved revision. Chrome verified Sigma ID lookup, persisted revision-specific results and Dark layout at 390 px. See [[Feature Map and Manual Test Guide]].

The [corpus evidence tests](../../Code/backend/tests/test_corpus_evidence.py) verify wrong commit and hash responses, independent static and dynamic results, matcher availability, timeout retry and retained revision identities. All 43 backend tests and the production build passed. See ADR-022 in [[Architecture Decision Records]].

## M02 offline relationship acceptance

**2026-12-11 · FR-02.1–FR-02.5, VT-02 and VT-03.** All 36 [semantic fixture pairs](../../Code/backend/tests/test_formal_relationships.py) resolved as expected with Z3 4.15.4 and agreed with the independent enumeration of their finite fixture domains. The cases cover case-folding, literal backslashes, wildcard width, list conjunction and disjunction, quantifiers, Boolean nesting, missing and empty fields, field references, windash alternatives and Base64 substring expansions. The tests used a 4,000 ms budget per fixture. Unit and API checks also recorded timeouts, explicit unsupported regex, exact revision bindings, and an immutable comparison after an edit and restart.

Chrome 153 tested the **Conditions → Compare rule logic** workflow in Light at 1,440 px and Dark at 390 px. It checked a historical right revision, disjointness, containment, equivalence, overlap, an empty rule and an unsupported rule. It displayed and downloaded a confirmed abstract witness and retrieved the identical evidence by ID. A one-millisecond API budget yielded unresolved timeout evidence. The existing M01 assessment for a saved corpus revision still matched its export after migrating the isolated database.

The production build and all 48 backend tests passed. Local Chrome evidence includes `m02-formal-comparison-light.png` and `m02-unsupported-mobile-dark.png`. The downloaded `m02-formal-comparison.json` hashes to `aeaaa634e735b28ecdac740ea83ddba6393c14f7fb03194fa2a35f8485c1d043`. Chrome reported zero console and network errors. See ADR-023 in [[Architecture Decision Records]].

## M09 and M10 offline detection evidence

**2026-12-12 · Offline FR-09.1, FR-09.5 and partial M09/M10 verification.** Chrome 153 opened the run form from Studio revision 1, uploaded the [two-event Sysmon fixture](../../Code/fixtures/matcher/sysmon-process-create.json) and compared the same file with revision 2. Chainsaw 2.16.5 matched records 1 and 2 for revision 1 and only record 1 for revision 2. Run `38e78f36-3707-4959-b4a8-1bbfc5c4a986` recorded one retained, zero gained and one lost. The Lost filter displayed record 2. Run `7bbc66f2-fac5-42f0-bfef-d1172d26d208` completed with zero hits. Run `79653354-4ef6-45ec-bd4d-46c35bf56a45` skipped a Chainsaw-rejected windash rule and showed its lint reason. An empty array returned the expected HTTP 422 without a run. The browser had no unexpected request or application errors.

**Evidence.** The run reloaded by its UUID and opened from Recent runs. Chrome downloaded `offline-run-evidence.json` with SHA-256 `6a4a10b1c7f603200c9442aa9d12b7192bd91677e84cba323b803c35df5bc252` and `offline-run-events.json` with the original input hash `8abbdf91543ec2ba92eb6580cbe10f1c0f8de8d3c303b79b039ed9fea7a47f77`. The local screenshots `comparison-light.png` and `comparison-dark-mobile.png` show the desktop and 390 px results. Chrome measured that both the table and page fit at 390 px.

The [five backend detection-run tests](../../Code/backend/tests/test_detection_runs.py) cover real Chainsaw matches, zero hits, parser rejection, reversed comparison, base64 upload and exact byte retrieval, mapping mismatch, missing executable, timeout, a mismatched output event, malformed inputs, idempotent retries and interrupted attempts. The frontend production build passed. The final backend suite passed 52 of 53 test methods. The existing M02 semantic test timed out on the Base64 offset and Unicode windash fixtures within its 4,000 ms per-fixture budget. Earlier runs timed out only on Base64 offset. A clean archive of pre-change commit `32f0265` reproduced the Base64 offset timeout. See KI-09 in [[Known Issues]].

Schema 10 migration kept exact fingerprints for all eight prior tables on each preview and passed SQLite integrity and foreign key checks. Read-only Chrome verification showed the current detection routes with five active rules on 8000 and 1,203 on 8766. The QA uploads used an isolated database. All fixture runs keep their **Unattributed** flag. Attributed EVTX and formal VT-24 are tracked in [[Pending Tasks]].

## M03 guest reset and repeatable run

**2026-12-13 · VT-04 and FR-03.1, FR-03.4 and FR-03.5 verification.** The host ran [run-m03.ps1](../../Code/lab/m03/run-m03.ps1) twice in sequence on VMware Workstation 26.0.0 against the Windows 10 Pro 19045.6456 guest. Both runs used snapshot `clean-baseline`, Sysmon 15.30 and config SHA-256 `055FEBC6…7162`. Placeholder command `placeholder-marker-v0` wrote the run ID to `C:\Lab\marker\run.txt`.

| Run | Result |
| --- | --- |
| `RUN-20261213-010858-2c473e` | COMPLETED. 4 of 4 preflight checks passed, exit 0. `cmd.exe` PID 3340 appears as Sysmon Event ID 1 at 20:09:21.779 UTC. The EVTX SHA-256 `725CE4B6…A6A801` matched in the guest and on the host. Rollback OK. |
| `RUN-20261213-011023-ae0240` | COMPLETED. 4 of 4 preflight checks passed, with no marker or run folder from the first run. Exit 0. `cmd.exe` PID 4372 appears as Event ID 1 at 20:10:44.648 UTC. EVTX SHA-256 `A18637CD…974468` matched. Rollback OK. |

**Failure behavior.** Before the final controller version, four runs (`RUN-20261213-010036-476920`, `-010204-6d7063`, `-010357-7ebeb2` and `-010644-eead77`) ended as `INFRA_ERROR`. Each had a recorded reason and a successful rollback. The cause was `vmrun` argument quoting, fixed by the phase `.cmd` wrappers under ADR-025.

**Not yet verified.** Cancellation with Ctrl+C, the `PREFLIGHT_FAILED` branch, timeout handling and allowlisted manifests. The run folders and EVTX files are local under `C:\SigmaAssure\runs`. See [[Windows Lab Controller]].

## M03 integration and review of PR #1

**2026-12-13 · Offline verification of FR-03.2–FR-03.5, partial FR-04.4/5 and M10/M11.** The reviewed merge was `302e720`. The pinned Sysmon XML matched the recorded SHA-256. The two real EVTX files and their reports were unavailable on this workstation. The earlier owner-reported tests above refer to the original script.

- [Offline PowerShell checks](../../Code/lab/m03/test-controller.ps1) passed under Windows PowerShell 5.1 and PowerShell 7.7. The suite checks syntax, fixed manifest, parameter rejection, XML identity, prerequisite failures, stale marker, nonzero exit and rollback status. An additional isolated controller copy under `data/m03-qa/` replaced VMware and credential handling with synthetic responses. All six scenarios produced readable records. These were completion, stale preflight, failed rollback, mismatched transfer, timeout and a simulated interruption. Failed rollback became `INFRA_ERROR`. The mismatched file was rejected. A simulated exit does not demonstrate live Ctrl+C behavior.
- All five [lab API tests](../../Code/backend/tests/test_lab_runs.py) passed, including UTF-8 BOM handling, retries, concurrent inserts, malformed inputs, altered evidence, restart and original-file downloads. The EVTX-shaped byte fixture contains **no events**. The importer checks signatures, file identity and report consistency. It does not decode event records.
- Chrome 153 on an isolated database rejected missing and mismatched captures (two expected HTTP 422 responses), accepted a matching synthetic pair and a failed preflight without a log (201), and replayed identical bytes without duplication (200). Both downloaded hashes matched. Reload, Light and Dark views and 320, 360, 1280 and 1400 px widths passed. Build and `pip check` passed.
- Verified SQLite backups, integrity, foreign keys and unchanged fingerprints for all 11 previous tables at ports 8000 and 8766. Chrome confirmed 5 and 1,203 active rules and empty lab histories respectively. Evidence is local in `data/m03-qa/schema-11-preview-proof.json`.
- All 18 targeted tests in `test_lab_runs`, `test_detection_runs` and `test_rule_revisions` passed together. The documentation validator checked 43 notes without errors or warnings and its 10 unit tests passed.
- Full suite had 57 of 58 test methods passing. Three subcases in one M02 method timed out on the final run. The clean `302e720` archive reproduced windash and Base64 timeouts. All three cases gave the expected classifications with a 20 s diagnostic budget. No test or product budget changed. See KI-09 in [[Known Issues]].
