---
status: in-progress
last-updated: 2026-12-11
tags:
  - sigmaassure
  - modules
  - authoring
---

# Rule Engineering Studio

Implement UC-14 and FR-EX.01–FR-EX.04. Manual creation, import, editing and duplication are the base flow. Save immutable revisions and preserve upstream rules and provenance. Give each duplicate a distinct identity. Store derived source relationships when the original identity is available. Use the same editor for drafts produced with [[AI Integration]].

For each revision display YAML/Sigma validity, supported-profile eligibility, pinned mapping diagnostics and a read-only view of supported Boolean logic. For optional ATT&CK tags, verify that identifiers exist in the pinned catalog and let the reviewer assess relevance. Keep Draft, Reviewed and Archived as local workflow states. Display Validated as a result scoped to the revision, required positive and negative cases and exact matcher configuration.

A useful fixture is a team-owned LabInventory.exe policy that alerts on the Downloads launch and leaves the Program Files launch quiet. Compare v1 and v2 with both YAML and per-case differences backed by the same events. An unloaded rule, failed replay or missing required artifact leaves its case inconclusive. See [[Database Design]], [[Frontend Architecture]], [[Change Assessment]] and [[Test Cases]].

## First working workflow

The Rule Library delivers the import and validation slice of UC-14. A user can preview validation, save the imported result, and inspect the three checks, diagnostics, hash and original YAML. Profile-ready means the rule is admitted to the recorded initial profile. Live matcher behavior, editing, revision history, and the visual condition tree remain pending.
