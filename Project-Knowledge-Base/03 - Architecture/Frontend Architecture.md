---
status: in-progress
last-updated: 2026-12-11
tags:
  - sigmaassure
  - architecture
  - frontend
---

# Frontend Architecture

Add a Studio area with rule list, editable YAML, read-only condition tree, metadata and tagged diagnostics, test case list, per-case evidence and revision selector. Render YAML and captured event strings as text. Keep automatic drafts editable in the same form as manual rules. A comparison screen selects Library, Mapping or Sysmon and shows both input versions, reasons for inconclusive cases and evidence links.

Use an accessible keyboard-editable editor and text labels for every state. Separate reviewed metadata from replay status. Replaying an old revision loads that revision's saved test inputs. Avoid overwriting a concurrent edit by sending the base revision identifier. The Studio uses CodeMirror for YAML syntax highlighting, editing and revision comparison. See [[Rule Engineering Studio]], [[Use Cases]], [[API Architecture]] and [[Coding Standards]].

## Implemented rule library

[React entry point](../../frontend/src/main.tsx), [workspace](../../frontend/src/App.tsx), [rule editor](../../frontend/src/RuleEditorDialog.tsx) and the [typed client](../../frontend/src/api.ts) support file upload, paste, non-persistent validation, import, outcome filters, title/filename search, pagination and a validation and YAML inspector. Empty, error and loading states are explicit. The inspector preserves source bytes when they originated as UTF-8 and shows the source fingerprint. The bundled sample is a lab fixture that the user can open from the empty state.

The [SigmaAssure design system](../../.stitch/DESIGN.md) uses compact navigation and restrained borders in the original indigo and slate palette with local Inter. [Library charts](../../frontend/src/LibraryOverview.tsx) show latest-revision validation breakdown and the last 14 UTC days of rule creation. Each legend control applies the table filter. The inspector appears on request, and the full-width table sorts by most recent revision. Chart counts come from the library response and stay global during search, filtering and paging.

## Implemented Studio authoring

The [YAML editor](../../frontend/src/YamlEditor.tsx) provides syntax highlighting, line numbers and keyboard editing. The shared [rule dialog](../../frontend/src/RuleEditorDialog.tsx) distinguishes imports from authored saves and invalidates the preview when filename or source changes. A stale revision keeps the draft open and refreshes the inspector. [History](../../frontend/src/RuleHistory.tsx) displays saved versions with pagination. The [comparison dialog](../../frontend/src/RevisionCompareDialog.tsx) fetches two immutable revisions and shows their source changes side by side. The authoring and comparison bundles load on demand. The narrow layout contains horizontal scrolling inside the diff.

## Implemented replay workspace

[Rule Studio](../../frontend/src/RuleStudio.tsx) opens the instructor demo from the navigation or a saved rule from its Library inspector. Hash routes allow direct links and reload in the built app. The selected revision governs the YAML and fixture run. Changing revision clears the earlier run, and the UI checks returned source and case-set fingerprints before presenting a comparison. [Replay results](../../frontend/src/ReplayResults.tsx) show verdict counts, expected and observed results, and an inspected case's event and evaluated fields. Profile ready and fixture run status remain visible as independent outcomes. See [[Rule Engineering Studio]] for the demo flow.
