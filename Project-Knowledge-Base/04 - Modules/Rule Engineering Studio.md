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

The Rule Library delivers the import and validation slice of UC-14. A user can preview validation, save the imported result, and inspect the three checks, diagnostics, hash and original YAML. Profile-ready means the rule is admitted to the recorded initial profile. This status describes profile eligibility. Live matcher behavior and the visual condition tree remain pending.

## Authoring and revision comparison

Create a rule from **New rule**, or select an imported or authored rule and choose **Edit YAML**. **Validate** evaluates the current draft without saving. A successful YAML and Sigma check enables saving the exact draft. Profile eligibility remains an independent result. **History** contains each saved revision. **Compare revisions** selects any two saved revision numbers and displays the original and changed YAML side by side. Imports can still retain malformed sources for diagnosis and later repair. See [[API Architecture]], [[Database Design]] and [[Test Cases]].

## Instructor demo

1. Open **Rule Studio** from the sidebar. The built-in case set loads without importing a rule. It contains [two synthetic Sysmon-shaped process events](../../fixtures/replay/lab-inventory-v1.json).
2. Choose revision 1 and run replay. The [broad revision](../../fixtures/rules/lab-inventory-all-launches.yml) matches the Downloads and Program Files launches, so the Program Files case fails. Choose revision 2 and run the [narrower rule](../../fixtures/rules/lab-inventory-downloads.yml). It matches Downloads and leaves the Program Files case quiet.
3. Choose **Compare revisions** to run both revisions against the same inputs, inspect the YAML diff and compare the case outcome bars. Click **Program Files launch** to show its event and the image field checks. **Inputs and fingerprints** gives the identifiers needed to repeat the run.

From a Library record, **Open in Studio** replays its selected immutable revision on the same fixed case set. The saved rule comparison replays the selected and preceding revision. Fixture results are calculated on demand and stay scoped to the visible inputs. Full Chainsaw execution, editable case sets, persisted replay evidence and the formal Validated gate remain pending for FR-EX.03 and VT-24. See [[Test Cases]] and [[Backend Architecture]].
