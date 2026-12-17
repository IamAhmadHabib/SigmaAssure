---
status: implemented
last-updated: 2026-12-17
tags:
  - sigmaassure
  - modules
  - matching
  - evidence
---

# Offline Detection Runs

**Detection runs** invokes pinned Chainsaw 2.16.5 against one uploaded Sysmon Process Create JSON file and one or two exact saved revisions. **Validation → Run against events** opens the form with the Studio revision selected. Use a pair of versions of the same rule to compute retained, gained and lost matches on identical input. The chart also counts the input records matched by neither version. See [[Feature Map and Manual Test Guide]] for an end-to-end rehearsal.

## Input contract

The `chainsaw-sysmon-json-v1` contract accepts one UTF-8 JSON array up to 1 MiB and 1,000 records. Each member has `Event.System` and `Event.EventData` objects. The provider must be `Microsoft-Windows-Sysmon`, the channel `Microsoft-Windows-Sysmon/Operational` and the integer event ID 1. Require a nonempty computer name, a positive unsigned record ID and an RFC 3339 timestamp. The tuple of computer name with case folded, channel and record ID is unique within a file. Report record IDs as strings so the browser can display every 64-bit identifier accurately.

The browser sends the exact file bytes. The API rejects malformed or ambiguous input before creating a run. Both revisions use the same bytes and pinned mapping. Chainsaw reads the event strings as data. The workspace stores the uploaded file locally and exposes its SHA-256 with an exact download. Attribution is recorded as **Unattributed** for this contract. See [[Security Architecture]] and [[API Architecture]].

Use **Use sample events** to load the pinned two-event synthetic fixture. [Demo · Inventory (two paths)](../../Code/fixtures/rules/formal-demo/demo-inventory.yml) matches both events. [Demo · Inventory (Downloads only)](../../Code/fixtures/rules/formal-demo/demo-downloads.yml) matches one.

For a completed M03 capture on Windows, [export_sysmon_process_create.ps1](../../Code/scripts/export_sysmon_process_create.ps1) verifies the report's EVTX hash and derives JSON from the recorded guest UTC window plus the flush interval. Save the JSON locally and upload it with [Demo · Windows lab marker](../../Code/fixtures/rules/formal-demo/demo-lab-marker.yml). Keep the paired originals in **Lab runs**. Window filtering and a rule hit establish a bounded offline matcher result. Formal process attribution and independent effect verification remain open. See [[Windows Lab Controller]] and [[Test Cases]].

## Outcome and evidence

Chainsaw first receives the saved YAML. After a recognized modifier rejection, it can retry with a temporary rule that expands the supported `contains|windash` or `re|i` selector. A successful adapted run records the original rejection, adaptation version and hash of the input Chainsaw read. The saved YAML, rule ID and uploaded event bytes retain their original identities. See ADR-030 in [[Architecture Decision Records]].

- **Completed** requires exactly one loaded detection, successful process exit and a machine-readable result backed by completion totals. Every match must reference the supplied rule and join to the full input document. An empty match array is a completed scan with zero hits.
- **Skipped** records an inapplicable or rejected revision, including the available Chainsaw loader diagnostic. **Failed** records an infrastructure or evidence verification problem. Both leave match evidence unresolved.
- A comparison uses input row numbers as shared references within one immutable file and returns event IDs and timestamps per revision. Compute differences only after both revisions complete. A run with an expired worker lease is **Interrupted** and has no completed results.

An evidence ID links the run, original file hash, rule revision IDs and hashes, matcher and mapping, command arguments, completion state and matched event identifiers. The JSON export includes the digest of decoded matcher stdout. The source events have their own download. Reusing the same request ID with unchanged inputs retrieves the stored attempt. Retries that should invoke Chainsaw again use a new request ID. See [[Database Design]], [[Test Cases]] and ADR-024 in [[Architecture Decision Records]].

## Remaining integration

M04 must establish captured EVTX provenance and attribution before the SRS experiment baseline can be accepted. M09 still needs experiment-linked collateral rules and comparison-set outcomes. M10 still needs approved manifest execution records, findings and reduction and repeatability lineage. Formal FR-EX.03 and VT-24 keep their existing review status. See [[Functional Requirements]], [[Change Assessment]] and [[Pending Tasks]].
