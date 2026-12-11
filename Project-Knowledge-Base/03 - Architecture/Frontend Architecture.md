---
status: planned
last-updated: 2026-12-11
tags:
  - sigmaassure
  - architecture
  - frontend
---

# Frontend Architecture

Add a Studio area with rule list, editable YAML, read-only condition tree, metadata and tagged diagnostics, test case list, per-case evidence and revision selector. Render YAML and captured event strings as text. Keep automatic drafts editable in the same form as manual rules. A comparison screen selects Library, Mapping or Sysmon and shows both input versions, reasons for inconclusive cases and evidence links.

Use an accessible keyboard-editable editor and text labels for every state. Separate reviewed metadata from replay status. Replaying an old revision loads that revision's saved test inputs. Avoid overwriting a concurrent edit by sending the base revision identifier. The editor package remains open. See [[Rule Engineering Studio]], [[Use Cases]], [[API Architecture]] and [[Coding Standards]].
