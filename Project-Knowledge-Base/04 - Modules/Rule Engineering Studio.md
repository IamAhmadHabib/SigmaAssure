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

For formal acceptance context, a team-owned LabInventory.exe example covers Downloads and Program Files process events. The original study and synthetic demonstration are recorded in [[Test Cases]]. The active Studio concentrates on authoring and source review under ADR-011.

## First working workflow

The Rule Library delivers the import and validation slice of UC-14. A user can preview validation, save the imported result, and inspect the three checks, diagnostics, hash and original YAML. Profile-ready means the rule is admitted to the recorded initial profile. This status describes profile eligibility. The condition view is described below.

## Authoring and revision comparison

Create a rule from **New rule**, or select an imported or authored rule and choose **Edit YAML**. **Validate** evaluates the current draft without saving. A successful YAML and Sigma check enables saving the exact draft. Profile eligibility remains an independent result. **History** contains each saved revision. **Compare revisions** selects any two saved revision numbers and displays the original and changed YAML side by side. Turn on **Only changed lines** to collapse unchanged blocks with nearby context. Imports can still retain malformed sources for diagnosis and later repair. See [[API Architecture]], [[Database Design]] and [[Test Cases]].

## Review a rule

1. Open a rule from the Library, a saved view, or the command palette. **YAML** shows the exact snapshot and offers copy and download. **Properties** sits alongside the main tab on wide screens and labels Windows rules with the Windows logo. **Validation** shows YAML, Sigma and profile checks. Open **Conditions** to inspect the branching Boolean tree and click a named node to open its source values.
2. Open **History** and select an older revision to inspect it. Use **Compare revisions** to review the two saved YAML sources side by side.
3. **Duplicate** creates an authored copy from the displayed valid revision. The copy gets a distinct Sigma ID and a link to the exact source revision. **Star rule** keeps the rule in the workspace's starred view.
4. Select a Library row to reveal **Delete … selected** beside Export. Confirm removal from the active workspace. Existing links still open read-only revisions for provenance, including a duplicate's original source. Reimport the exact original filename and bytes to restore an imported rule. See [[Feature Map and Manual Test Guide]].

## Review fields and technique tags

In **Validation**, **Field mapping** identifies which declared selector fields have a path in the pinned Sysmon Event ID 1 schema. It shows the selectors that declare each field, casing hints, unresolved names and keyword selectors without a named field. It reports unsupported log sources explicitly. Collected event data is required to verify field availability.

**ATT&CK tags** checks optional YAML tags against the local Enterprise ATT&CK 20.1 catalog. It shows the known technique, subtechnique or tactic name and flags unknown, malformed or retired identifiers. Open the same report from **Field mapping and ATT&CK** after draft validation. The reports assist review. YAML and Sigma validation govern authoring saves. See [[API Architecture]], [[References]] and [[Test Cases]].

The earlier fixture demo was retired at the user's request. The formal FR-EX.03 and VT-24 text remains in the approved baseline pending a Scope and SRS decision. See [[Architecture Decision Records]] and [[Pending Tasks]].
