---
status: in-progress
last-updated: 2026-12-11
tags:
  - sigmaassure
  - architecture
  - frontend
---

# Frontend Architecture

The Studio supports local authoring and review of immutable rule revisions. Render YAML, rule metadata and condition values as text. Keep drafts editable in the same CodeMirror editor. A save sends its base revision identifier to detect concurrent edits. A previously saved revision can be opened by number and retains its original source hash. See [[Rule Engineering Studio]], [[Use Cases]], [[API Architecture]] and [[Coding Standards]].

## Workspace and charts

[App](../../frontend/src/App.tsx) provides the navigation, theme toggle, [command palette](../../frontend/src/CommandPalette.tsx) and hash routes for Overview, Library, starred and saved views, and individual Studio revisions. The [entry point](../../frontend/src/main.tsx) applies the browser's saved theme before rendering the workspace. A missing, invalid or inaccessible preference starts in Light. The header switch stores the chosen theme in the current browser and still updates the page if storage is blocked.

[Shared styles](../../frontend/src/styles.css) define the Light baseline, the Dark override, cobalt accents and the neutral active navigation fill. The [design specification](../../.stitch/DESIGN.md) records the dashboard and sidebar colors. [Overview](../../frontend/src/LibraryOverview.tsx) uses global latest-revision totals and 7 or 14 days of UTC creation counts. Validation legend links and selected dates open the matching Library filter.

Overview presents metrics, charts and recent rule links. Create and import controls belong to the Library and Studio. The sidebar gives each custom saved view a remove button. Removing the active preset opens the unfiltered Library and removing any other preset leaves the current page in place.

[Rule Library](../../frontend/src/RuleLibrary.tsx) combines search, validation, severity, origin and date filters with server-side paging and sort. It can export a page selection as a JSON metadata report. SQLite persists stars per rule. Named filter and sort presets are stored on this browser using [workspace helpers](../../frontend/src/workspace.ts). The palette finds saved rules by title, filename or Sigma ID and supports keyboard navigation.

The [folder import dialog](../../frontend/src/FolderImportDialog.tsx) reads nested YAML through the browser directory picker and posts batches of up to 24 files. It reports unsupported encoding and oversized files individually, keeps accepted batches committed when paused, and supports retrying the current batch after a request error. Search, outcome filters and pagination work on the in-memory report. Export the JSON report before closing it to keep the full run results. Saved rule links open revision 1 in a separate tab and its **Folder provenance** disclosure loads persisted source details. See [[API Architecture]] and [[Feature Map and Manual Test Guide]].

The progress bar, processed count and percentage stay at the top of the dialog and update after each batch. The Studio picker shares Library search and pagination. It opens any active rule by title, filename or Sigma ID. The Validation tab shows the current profile result and exposes the at-save result on revisions with an older profile.

## Rule Studio

[Rule Studio](../../frontend/src/RuleStudio.tsx) opens saved YAML, independent validation checks, a parsed Boolean condition view and a revision list. It can copy or download raw source, duplicate a valid selected revision with a source link, or edit the latest revision. The [rule dialog](../../frontend/src/RuleEditorDialog.tsx) preserves the separate import and authored save semantics. [Revision diff](../../frontend/src/RevisionCompareDialog.tsx) presents the two immutable YAML snapshots. The narrow layout contains scroll inside the diff. See ADR-011 in [[Architecture Decision Records]] for the retirement of the instructor replay UI.

The [review panel](../../frontend/src/RuleReview.tsx) loads the exact open revision in **Validation**. It shows mapped and unmapped field counts, selector provenance, Sysmon XML paths, and ATT&CK states with text labels. The editor offers the same details in a collapsed disclosure after validation and shows the advisory count. Typing invalidates the prior preview. The panels use shared Light and Dark theme tokens. See [[API Architecture]] and [[Test Cases]].

Checking rows in the Library exposes **Delete … selected** beside **Export … selected**. The [confirmation dialog](../../frontend/src/RuleDeleteDialog.tsx) lists the checked rules, focuses Cancel and submits each row's latest revision identity. A successful delete refreshes the active views. Star buttons fill yellow across both themes. Existing Studio links show deleted rules and their read-only history. See [[Feature Map and Manual Test Guide]].

In the unfiltered Library, checking a complete page offers an expanded selection of all active rules. The same Delete control opens a count-based confirmation using a fresh deletion preview. Export in this selection mode covers the displayed page. See [[API Architecture]] and ADR-018 in [[Architecture Decision Records]].
