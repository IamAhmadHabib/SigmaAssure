---
status: current
last-updated: 2026-12-17
tags:
  - sigmaassure
  - governance
  - agents
---

# Documentation Governance

The root [AGENTS.md](../../AGENTS.md) defines maintenance obligations, the task workflow and the Definition of Done. This vault is the living project memory. The formally approved Word baseline controls formal commitments. Document team-approved extensions as such until institutional approval exists. Code and recorded test evidence determine implementation status.

## Status and records

Use **approved**, **proposed**, **planned**, **in-progress**, **implemented**, **tested**, **deprecated** or **rejected** to describe requirements and features. Evidence distinguishes implemented from tested. **Current** applies to an actively maintained reference note. Use **current**, or one of the above values, for note-wide metadata and state item-by-item status in notes with mixed content.

Use YAML properties at the top of every note. Required keys are status, last-updated in YYYY-MM-DD and a block list of tags containing sigmaassure. Use unique note titles. Add meaningful WikiLinks in both the navigation and relevant peer notes. Link repository files from the vault with relative Markdown paths. Update the date when the note materially changes.

## Maintenance in each change

1. Update the affected canonical component, requirement, test and API/schema notes with observed facts.
2. Update [[Current Project State]], [[Pending Tasks]], [[Progress Log]], [[Changelog]] and [[Session Handover]] for significant work. Record validation evidence, changed files and the next action.
3. Log architectural changes in [[Architecture Decision Records]], and use a new linked entry to preserve superseded history.
4. Run the validator bundled with [[Development Setup]]. Fix broken links and orphans. Check stale-note and source-change warnings. Review the diff against working code and documents.
5. Put code and its documentation in the same version-controlled change. Preserve evidence of approvals and exclude credentials, secret prompts and sensitive logs from the vault.
6. Automatically commit and publish each verified change to the configured GitHub repository with its vault updates. Apply the same process to documentation-only tasks. [[Development Setup]] owns the steps for public and private remotes and the rules for local institutional originals.

[[Knowledge Base Map]] lists canonical notes. [[Project Context]] provides context recovery.
