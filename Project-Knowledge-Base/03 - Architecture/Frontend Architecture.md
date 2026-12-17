---
status: in-progress
last-updated: 2026-12-17
tags:
  - sigmaassure
  - architecture
  - frontend
---

# Frontend Architecture

The Studio supports local authoring and review of immutable rule revisions. Render YAML, rule metadata and condition values as text. Keep drafts editable in the same CodeMirror editor. A save sends its base revision identifier to detect concurrent edits. A previously saved revision can be opened by number and retains its original source hash. See [[Rule Engineering Studio]], [[Use Cases]], [[API Architecture]] and [[Coding Standards]].

## Workspace and charts

[App](../../Code/frontend/src/App.tsx) provides navigation, a segmented theme switch, the [command palette](../../Code/frontend/src/CommandPalette.tsx) and hash routes for Overview, Library, starred and saved views, and individual Studio revisions. The [entry point](../../Code/frontend/src/main.tsx) applies the browser's saved theme before rendering the workspace. A missing, invalid or inaccessible preference starts in Light. The header switch stores the chosen theme in the current browser and still updates the page if storage is blocked.

[Theme styles](../../Code/frontend/src/styles.css) define the Light baseline, graphite Dark override and shared semantic colors. [Workspace panel styles](../../Code/frontend/src/workspace-panels.css) apply the layouts in the [design specification](../../.stitch/DESIGN.md). [Overview](../../Code/frontend/src/LibraryOverview.tsx) uses global latest-revision totals and one 30-day response for the 7-, 14- and 30-day UTC activity views. The columns show daily additions and the line shows the cumulative total within the visible period. Metric cards, validation and severity legend links and selected dates open the matching Library filter.

Overview presents metrics, charts and recent rule links. Create and import controls belong to the Library and Studio. The sidebar gives each custom saved view a remove button. Removing the active preset opens the unfiltered Library and removing any other preset leaves the current page in place.

[Rule Library](../../Code/frontend/src/RuleLibrary.tsx) combines search, validation, severity, platform, origin, ATT&CK, Sigma status and date filters. Facet options come from current saved source. It shows numbered pages with 15, 30 or 50 rules per page and the latest revision's technique and severity chips. It can export a page selection as a JSON metadata report. SQLite persists stars per rule. Named filter and sort presets are stored in this browser using [workspace helpers](../../Code/frontend/src/workspace.ts). The palette finds saved rules by title, filename or Sigma ID and supports keyboard navigation.

The [folder import dialog](../../Code/frontend/src/FolderImportDialog.tsx) reads nested YAML through the browser directory picker and posts batches of up to 24 files. It reports unsupported encoding and oversized files individually, keeps accepted batches committed when paused, and supports retrying the current batch after a request error. Search, outcome filters and pagination work on the in-memory report. Export the JSON report before closing it to keep the full run results. Saved rule links open revision 1 in a separate tab and its **Folder provenance** disclosure loads persisted source details. See [[API Architecture]] and [[Feature Map and Manual Test Guide]].

The progress bar, processed count and percentage stay at the top of the dialog and update after each batch. The Studio picker shares Library search and pagination. It opens any active rule by title, filename or Sigma ID. The Validation tab shows the current profile result and exposes the at-save result on revisions with an older profile.

The folder dialog offers a pinned SigmaHQ identity or a local reported identity. The pinned mode hashes selected bytes, displays mismatches before a write and displays verified counts as the exact sources save. When import finishes, **Check matcher load** measures the saved revision IDs in batches with independent progress and filters. The JSON export includes both verdicts, probe provenance and any failed verification. Studio's **Validation** tab exposes the stored matcher result for the exact revision. **Folder provenance** identifies a verified commit when a proof exists. See ADR-022 in [[Architecture Decision Records]] and [[Test Cases]].

**Loaded via compatibility** denotes a successful check of a temporary rule form. The total loaded count includes these checks, with an adapted subtotal. The JSON export records the adaptation version, input hash and original rejection. See ADR-030 in [[Architecture Decision Records]].

The Library's **Chainsaw** disclosure summarizes existing load assessments for the latest active revisions under the pinned matcher. It shows direct and adapted loads, skipped checks, errors and unchecked revisions. The folder dialog retains its selected-corpus counts and diagnostics.

## Rule Studio

[Rule Studio](../../Code/frontend/src/RuleStudio.tsx) opens a full-width YAML pane in its main column beside Properties. Properties shows the Windows logo and a text platform label for Windows rules, ATT&CK facets, copyable identifiers and folder provenance where recorded. **Conditions** opens the expanded Boolean graph. Selector nodes expand and focus their corresponding source-value disclosure. **Validation** and **History** keep detailed results and saved versions accessible. Validation review and condition results load when their own tab opens. Narrow layouts stack panels and contain wide graphs and diffs within their own scroll area. See ADR-021 in [[Architecture Decision Records]].

The [rule dialog](../../Code/frontend/src/RuleEditorDialog.tsx) preserves separate import and authored saves. The [revision diff](../../Code/frontend/src/RevisionCompareDialog.tsx) presents two immutable snapshots with line numbers and change highlights. **Only changed lines** uses CodeMirror's unchanged-block collapse with nearby context. The footer shows changed blocks and a severity difference where applicable.

In **Conditions**, [Compare rule logic](../../Code/frontend/src/FormalCompareDialog.tsx) opens a comparison for the revision on screen. Search across the Library by title, filename or Sigma ID and choose the right revision number. The dialog reports the relationship, individual and shared or exclusive queries, applicable diagnostics and downloadable evidence. Witness fields are shown in disclosures. The profile states the domain and presence assumptions. See [[API Architecture]] and [[Test Cases]].

The Venn diagram maps **Left only**, **Both rules** and **Right only** to their solver statuses. The circles have a fixed layout. Blue, indigo and violet distinguish found models in the left, shared and right regions across both themes. Empty regions use the muted surface and unresolved checks use amber hatching. Text labels carry the same statuses for accessible reading. The diagram uses the recorded region queries or derives the regions when an individual rule is proven empty.

The verdict includes a plain-language explanation. **Example found** means Z3 constructed a hypothetical process event for the region. The three pair results each show the example fields and whether the same event matches the left and right rules. Each side shows the decisive conditions when available. Additional generated fields remain available in a disclosure. An empty row states which match was ruled out within the supported domain. A timeout or unchecked row states the limitation. Individual satisfiability checks inform empty-rule verdicts and remain in the downloadable evidence.

The [Studio request](../../Code/frontend/src/api.ts) gives each solver query up to 15 seconds. Later queries receive their own time after an earlier timeout. The comparison can use up to 75 seconds of solver time across the five queries. The result records the applied budget and scope, and timeouts remain visible as unresolved evidence. See ADR-028 and KI-09 in [[Known Issues]].

**Compare rule logic** displays `process-creation-strings-v2` on new evidence, including comparisons with supported regex selectors. A regex outside the subset produces a diagnostic on the affected rule. A solver timeout still appears on the affected query. See ADR-029 and [[Test Cases]].

The [review panel](../../Code/frontend/src/RuleReview.tsx) loads the exact open revision in **Validation**. It shows mapped and unmapped field counts, selector provenance, Sysmon XML paths, and ATT&CK states with text labels. The editor offers the same details in a collapsed disclosure after validation and shows the advisory count. Typing invalidates the prior preview. The panels use shared Light and Dark theme tokens. See [[API Architecture]] and [[Test Cases]].

Checking rows in the Library exposes **Delete … selected** beside **Export … selected**. The [confirmation dialog](../../Code/frontend/src/RuleDeleteDialog.tsx) lists the checked rules, focuses Cancel and submits each row's latest revision identity. A successful delete refreshes the active views. Star buttons fill yellow across both themes. Existing Studio links show deleted rules and their read-only history. See [[Feature Map and Manual Test Guide]].

In the unfiltered Library, checking a complete page offers an expanded selection of all active rules. The same Delete control opens a count-based confirmation using a fresh deletion preview. Export in this selection mode covers the displayed page. See [[API Architecture]] and ADR-018 in [[Architecture Decision Records]].

## Detection runs

[Detection runs](../../Code/frontend/src/DetectionRuns.tsx) provides a sidebar entry and links to uploaded-event evidence by run UUID. Studio's **Validation → Run against events** prefills the exact revision. The form resolves saved revision UUIDs and uploads the unmodified event bytes. **Use sample events** selects the bundled synthetic fixture through the same file flow. [Run details](../../Code/frontend/src/DetectionRunDetail.tsx) shows outcome badges, links back to saved YAML, the match change chart, event identity filters and downloads. On narrow screens, the event timestamp sits below the computer name. See [[Offline Detection Runs]] and [[Test Cases]].

## Lab runs

[Lab runs](../../Code/frontend/src/LabRuns.tsx) opens at `#lab` via the sidebar or Commands. `#lab/<run_id>` reopens a saved report without VM access. Both run screens load with the application entry bundle so switching to them from an open tab needs no separate route bundle. The lab page separates controller status, transfer checks and limitations. Downloads link to the exact, hash-checked originals. See [[Windows Lab Controller]] and [[Test Cases]].
