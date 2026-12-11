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

[App](../../frontend/src/App.tsx) provides the navigation, theme toggle, [command palette](../../frontend/src/CommandPalette.tsx) and hash routes for Overview, Library, starred and saved views, and individual Studio revisions. [Shared styles](../../frontend/src/styles.css) own both theme palettes and give the active navigation row a neutral fill. The [entry point](../../frontend/src/main.tsx) applies the browser's saved theme before rendering the workspace, using dark as the fallback. The [design specification](../../.stitch/DESIGN.md) records layout and color guidance. [Overview](../../frontend/src/LibraryOverview.tsx) uses global latest-revision totals and 7 or 14 days of UTC creation counts. Validation legend links and selected dates open the matching Library filter.

[Rule Library](../../frontend/src/RuleLibrary.tsx) combines search, validation, severity, origin and date filters with server-side paging and sort. It can export a page selection as a JSON metadata report. SQLite persists stars per rule. Named filter and sort presets are stored on this browser using [workspace helpers](../../frontend/src/workspace.ts). The palette finds saved rules by title, filename or Sigma ID and supports keyboard navigation.

## Rule Studio

[Rule Studio](../../frontend/src/RuleStudio.tsx) opens saved YAML, independent validation checks, a parsed Boolean condition view and a revision list. It can copy or download raw source, duplicate a valid selected revision with a source link, or edit the latest revision. The [rule dialog](../../frontend/src/RuleEditorDialog.tsx) preserves the separate import and authored save semantics. [Revision diff](../../frontend/src/RevisionCompareDialog.tsx) presents the two immutable YAML snapshots. The narrow layout contains scroll inside the diff. See ADR-011 in [[Architecture Decision Records]] for the retirement of the instructor replay UI.
