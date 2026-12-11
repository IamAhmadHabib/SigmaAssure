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

Use an accessible keyboard-editable editor and text labels for every state. Separate reviewed metadata from replay status. Replaying an old revision loads that revision's saved test inputs. Avoid overwriting a concurrent edit by sending the base revision identifier. The editor package remains open. See [[Rule Engineering Studio]], [[Use Cases]], [[API Architecture]] and [[Coding Standards]].

## Implemented rule library

[React entry point](../../frontend/src/main.tsx), [workspace](../../frontend/src/App.tsx), [import dialog](../../frontend/src/ImportDialog.tsx) and the [typed client](../../frontend/src/api.ts) support file upload, paste, non-persistent validation, import, outcome filters, title/filename search, pagination and a validation and YAML inspector. Empty, error and loading states are explicit. The inspector preserves source bytes when they originated as UTF-8 and shows the source fingerprint. The bundled sample is a lab fixture that the user can open from the empty state.

The [SigmaAssure design system](../../.stitch/DESIGN.md) applies concise typography, white panels and border emphasis from the [Attio reference](../../design/references/attio/DESIGN.md). The project uses its own indigo and slate palette, local Inter font and evidence-oriented layout.
