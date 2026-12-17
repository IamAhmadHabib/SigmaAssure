---
status: current
last-updated: 2026-12-17
tags:
  - sigmaassure
  - testing
  - traceability
---

# Feature Map and Manual Test Guide

Open the workspace in Chrome. Use [[Development Setup]] if the server is stopped. For edits and deletion, create or import a disposable rule so you can compare results without modifying project originals. [Local SigmaAssure workspace](http://127.0.0.1:8000/)

## Module progress

The progress counts use the five baseline functional requirements for each module in SRS §4.1–4.12. **Implemented** means the current product exposes the requirement in the supported profile. **Partial** means a runnable part contributes to that requirement. **Pending** means the requirement has no runnable implementation. These counts describe feature coverage. Formal acceptance and the seven extension requirements in §4.13 are tracked separately. See [[Module Overview]], [[Functional Requirements]] and [[Test Cases]].

| Module | Progress against five baseline requirements | What you can test |
| --- | --- | --- |
| **M01 · Rule Corpus Loader and Eligibility Checker** | **5 implemented.** Pinned source verification, pySigma parsing, static profile screening, revision lookup and Chainsaw load inventory, and structured export. | Run [bulk import from SigmaHQ](#bulk-import-from-sigmahq) and [single-file imports and validation](#imports-and-validation). |
| **M02 · Sigma IR and Formal Relationship Engine** | **5 implemented.** Typed predicates, Z3 classifications, empty and unresolved states, checked abstract witnesses, and independent evaluator agreement across 36 fixtures. | Run the [offline rule comparison](#offline-rule-comparison). |
| **M03 · Windows Lab and Execution Controller** | **3 implemented, 2 partial.** Clean resets, preflight and capture transfer have pilot evidence. The fixed marker, locking and timeouts contribute to FR-03.2 and FR-03.3. M05 approval and live cancellation remain open. | Run the offline PowerShell tests and [import lab evidence](#import-lab-evidence). See [[Windows Lab Controller]]. |
| **M04 · Sysmon Telemetry and Run Attribution** | **2 partial, 3 pending.** FR-04.4 checks transfer and export health. FR-04.5 stores the original EVTX. Rule-specific collection, bounded export, process attribution and normalized references remain pending. | Verify the capture digest and guest UTC window in [Lab runs](#import-lab-evidence). |
| **M05 · Procedure Manifests and Behavioral Oracle Framework** | **5 pending.** Managed manifests and independent behavior checks remain planned. | No current UI test. Acceptance needs labeled benign examples with verified, missing and stale observations. |
| **M06 · Mutation Operators and Dependency Model** | **5 pending.** The product has no candidate model or dependency engine. | No current UI test. |
| **M07 · Bounded Search and Budget Controller** | **5 pending.** The product has no experiment queue or search budget. | No current UI test. |
| **M08 · Witness Reduction and Minimality Assessment** | **5 pending.** The product has no reduction engine or minimality output. | No current UI test. |
| **M09 · Chainsaw Detection and Collateral Analysis** | **2 implemented, 2 partial, 1 pending.** FR-09.1 and FR-09.5 work with the pinned JSON matcher. Exact target load and full-file evaluation contribute to FR-09.2 and FR-09.3. Controlled captures and FR-09.4 collateral outcomes are pending. | Run [offline detection runs](#offline-detection-runs). |
| **M10 · Evidence Repository and Backend API** | **5 partial.** FR-10.1–FR-10.5 have offline run and event evidence, transactional hashes and commands, baseline and candidate links, local export and interrupted-run recovery. Experiment artifacts, approved manifests, findings and reduction and repeatability records remain pending. | Reload and download an [offline run](#offline-detection-runs). Check the same UUID through [the API](#local-api-and-persistence). |
| **M11 · Dashboard and Evidence Report Generator** | **3 partial, 2 pending.** FR-11.1, 11.3 and 11.4 have Overview, Library and Studio, validation diagnostics and JSON rule metadata export. Experiment views, evidence reports and PDF export are pending. | Run all of the Library, Overview, Studio, theme and navigation checks below. |
| **M12 · Benchmark Evaluation and Reproducibility Pipeline** | **5 pending.** Application regression tests and a versioned knowledge base support later reproducibility. The frozen benchmark, live measurements and reruns are pending. | Run the application and vault checks under [automated verification](#automated-verification). |

FR-EX.01 has the manual authoring and revision workflow. FR-EX.02 has static source, schema, condition and catalog checks. FR-EX.03 through FR-EX.07 still need product or formal scope work. See [[Rule Engineering Studio]], [[AI Integration]] and [[Change Assessment]].

## Imports and validation

1. Open **Rule Library → Import → Choose a file** and select [the bundled lab rule](../../Code/fixtures/rules/lab-inventory-downloads.yml). In the dialog set **Filename** to `manual-qa-inventory.yml` and keep the contents as uploaded. **Validate** should report YAML, Sigma and profile passes. **Import rule** opens the saved record. File drop and pasted YAML use the same editor. **Open sample rule** opens the bundled example from the command palette and applicable empty states.
2. Repeat with the same filename and source. The existing rule opens with the same local identity and history. Importing changed content under a new filename gives you a separate record.
3. Use **Import** again and paste `title: [broken` under `manual-qa-invalid.yml`. **Validate** should report a YAML error with a location. The import path can deliberately retain the invalid source for later repair. **New rule** and **Edit YAML** require YAML and Sigma to pass before saving.
4. Import a fresh copy of the sample under another filename. In the editor change `category: process_creation` to `category: file_event`. **Validate** should pass YAML and Sigma and report **Outside profile**. Library validation filters distinguish this record from **Invalid**. Specific failure reasons appear in **Validation**.

## Bulk import from SigmaHQ

Select **Verify pinned SigmaHQ Windows process creation** under **Corpus identity**. Choose the extracted `rules/windows/process_creation` directory and select **Verify and import**. The full approved folder verifies all 1,193 paths and hashes. An edited or incomplete copy displays missing, unexpected and changed paths before the import starts. Download the verification report for the full discrepancy list.

After import, select **Check matcher load**. Filter by **Skipped** to inspect parser reasons and download the report. In the pinned corpus, 1,105 rules loaded directly, 87 loaded via compatibility and one was skipped. An accepted rule can produce zero matches on the two synthetic events. A saved rule's **Validation** tab shows its result, and **Folder provenance** identifies the verified commit. See [[Test Cases]] and [[Development Setup]].

1. Use a disposable preview database for testing and open the Rule Library in Chrome. Extract the [pinned SigmaHQ archive](https://codeload.github.com/SigmaHQ/sigma/zip/97a340da810a1dc0a0f937caf462c912a9923528). Select **Import folder → Choose folder** and choose `rules/windows/process_creation` or another rules subfolder. The chosen folder and its subfolders are scanned for `.yml` and `.yaml`. Other file types are ignored. See [[Development Setup]] for `SIGMAASSURE_DB`.
2. Optionally enter `97a340da810a1dc0a0f937caf462c912a9923528` when using the pinned archive. Click **Import folder** and watch the progress bar and processed count at the top of the dialog. The current `windows-process-creation-v4` profile reports 1,193 **Passed**, 0 **Outside profile** and 0 **Failed** for the pinned process-creation folder. Use **Outside profile** to verify the empty result. See [[Test Cases]] for comparisons with earlier static profiles.
3. Filter on each outcome. Open a diagnostic under a file, search by relative path or title, and page through the results. Follow a saved result to revision 1 in Studio. Expand **Folder provenance** in Properties to inspect its reported path, commit and metadata. **Download report** keeps the aggregate counts, SHA-256 fingerprints, per-file reasons and revision IDs after the dialog closes.
4. To exercise the failure branch, put [the bundled sample](../../Code/fixtures/rules/lab-inventory-downloads.yml) in a nested subfolder of a disposable folder. Add a second copy with `category: file_event` and a third file named `malformed.yml` containing `title: [broken`. Expect one file in each outcome and a YAML diagnostic for the malformed file. Add a text README to check that it is ignored.
5. For a large import, click **Pause after batch**, then **Resume import**. The finished batch stays saved. Reimport the same folder to see **Existing source** for each unchanged, previously saved file. A matching deleted import is restored. Invalid UTF-8 and files over 64 KiB appear as **Failed** with **File not saved**. Readable invalid YAML stays available in Studio for repair. See [[Test Cases]] for recorded verification.

## Rule authoring and history

1. Choose **New rule**, give it a unique title and filename, and validate the scaffold. **Save rule** becomes enabled after YAML and Sigma pass. Edit a character and confirm the previous preview stops enabling Save until you validate again.
2. Open the imported `manual-qa-inventory.yml` record. **YAML** has the saved source with copy and download. **Properties** shows the Windows logo with the platform name, plus rule metadata and hashes. Open **Conditions** and click the `executable` or `downloads` node beneath **AND** to inspect its fields. Open **Validation** to check syntax, structure, eligibility and the field mapping.
3. Choose **Edit YAML**, change `level: low` to `level: high`, then **Validate → Save revision**. In **History** open **Revision 1** and verify it still shows `level: low`. Choose **Compare revisions** and check the old value on the left and the updated value on the right. Enable **Only changed lines** to collapse unchanged context and check the severity change in the footer. Select other pairs using the two revision fields.
4. On Revision 1, choose **Duplicate**. The copy opens with a new Sigma ID and **Copied from → Source revision 1**. Open the source link and check the old contents. When two editors start from the same base, saving one makes a different save from the other a conflict and keeps its draft available.
5. On the **Rule Studio** landing page, use the search field or page arrows to open any active saved rule. For rules assessed under the newer profile, open **Validation at save** to inspect the original verdict. **Conditions** displays the literal `null` and terms of a `contains|all` selector.

## Field mapping and ATT&CK

1. In **Validation** on a saved sample rule, check **Field mapping**. Both original selectors refer to one distinct `Image` field. The report lists the selector names, Sysmon Event ID 1 and the corresponding XML path.
2. Edit a disposable rule, adding `LocalInventoryField: sample` inside one selector. It should show **Unmapped** in the draft's **Field mapping and ATT&CK** disclosure. Use `image` with lowercase casing to see the `Image` hint. The mapping review describes the field schema. A guest capture is required to establish actual field availability.
3. Add the top-level line `tags: [attack.t1082, attack.t9999]`, then validate. **ATT&CK tags** should show an **Active** technique and an **Unknown ID** against **Enterprise 20.1**. Remove the unknown tag, validate again and check that its warning disappears from the draft. Saving a new revision preserves the prior revision's original source.

## Offline rule comparison

1. Open a saved process-creation rule in Studio. Under **Conditions**, select **Compare rule logic** and choose a second rule by title, filename or Sigma ID. Set the right revision number to compare against a historical version.
2. Compare an exact image-name rule with a suffix rule that covers it. Expect containment. Check the Venn diagram for the shared model and the empty exclusive region. Use the solver rows for example event fields and the individual rule checks. Repeat in Light and Dark mode.
3. Compare a rule with a supported regex, such as an anchored executable name, against a Sigma string rule. Check the v2 profile in the result. A regex with a word boundary still shows **Unsupported**. Download the evidence and retrieve it from **GET /api/rules/formal-comparisons/{comparison_id}**. The profile, exact revisions and query results should match the export. See [[Test Cases]].

### Verified demo pairs

Use **Import folder** to select `Code/fixtures/rules/formal-demo` as a local corpus. In Rule Studio, open the left rule's revision 1, select **Conditions → Compare rule logic**, then search for the right rule by filename and select revision 1. The starting [Inventory rule](../../Code/fixtures/rules/formal-demo/demo-inventory.yml) matches two exact executable paths.

| Expected verdict | Left YAML | Right YAML |
| --- | --- | --- |
| Equivalent | `demo-inventory.yml` | `demo-equivalent.yml` |
| Left contains Right | `demo-inventory.yml` | `demo-downloads.yml` |
| Right contains Left | `demo-downloads.yml` | `demo-inventory.yml` |
| Overlap | `demo-inventory.yml` | `demo-overlap.yml` |
| Disjoint | `demo-inventory.yml` | `demo-notes.yml` |
| Left rule is empty | `demo-empty.yml` | `demo-inventory.yml` |
| Right rule is empty | `demo-inventory.yml` | `demo-empty.yml` |
| Both rules are empty | `demo-empty.yml` | `demo-empty.yml` |
| Unsupported | `demo-inventory.yml` | `demo-unsupported.yml` |
| Unresolved with a deliberately short API budget | `demo-inventory.yml` | `demo-overlap.yml` |

The nine normal Studio examples finished within 3.2 seconds each in the verification run. For **Unresolved**, send the same overlap pair to `POST /api/rules/formal-comparisons` with `budget_ms: 1` and `budget_scope: "total"` using the two saved revision UUIDs. One way to find them is to search `GET /api/rules?q=demo-inventory.yml` and `GET /api/rules?q=demo-overlap.yml` and copy each `items[0].revision.id`. Studio continues using a 15-second budget per query. See [[Test Cases]] for the observed results.

## Offline detection runs

For a single-rule demo, choose **Demo · Inventory (two paths)** and **Use sample events** in **Detection runs**, then click **Run detection**. Expect two matches. Choose **Demo · Inventory (Downloads only)** to see one match from the same sample.

1. Import [the benign inventory rule](../../Code/fixtures/rules/lab-inventory-downloads.yml) with a disposable filename. Set its condition to `executable` in the import editor, validate and save it as revision 1. Open **Edit YAML**, set the condition to `executable and downloads`, validate and save revision 2.
2. Open **Detection runs** or use **Validation → Run against events** on the rule. Select the rule, enable **Compare with another revision**, choose baseline 1 and candidate 2, and upload [the Sysmon JSON fixture](../../Code/fixtures/matcher/sysmon-process-create.json). Click **Compare revisions**.
3. Confirm that revision 1 matched both events and revision 2 matched one. The chart should show one retained and one lost. Filter to **Lost** to see record 2. Run the comparison in reverse to verify one gained match.
4. Select **Download evidence** and **Download source events**. The evidence lists both revision UUIDs and hashes, the event and mapping hashes, and match IDs. Reload and open the same run from **Recent runs**. The exported source hash should equal the uploaded file's hash.
5. For a quiet run, change the image suffix in a disposable saved rule to `QuietSample.exe` and run it on the same event file. Expect **Completed** and zero matches. An invalid saved import is **Skipped**. Uploading an empty array shows an input error and creates no record. See [[Offline Detection Runs]] and [[Test Cases]].

## Library, charts and navigation

Expand **Chainsaw · … loaded** below the Library heading for stored load counts. A successful load means Chainsaw accepted the revision for evaluation on the probe. A loaded rule can have zero hits. For one selected corpus, use **Import folder → Check matcher load** and download the report for the per-rule outcomes.

1. Search by title, filename or Sigma ID. Combine validation, severity, origin, platform, Sigma status and **MITRE ATT&CK** filters. Check **Sort rules**. Choose 15, 30 or 50 rows per page and use the numbered pages. **Clear filters** returns the unfiltered view within the current Library context.
2. Use **Save view** to name a filter combination. Open the named view from the sidebar and reload. It should retain the filters and sort in the same browser. Use the trash icon beside a custom view's name to remove its preset. Verify that removing the active view opens the unfiltered Library, and that removing another view keeps the current page. Select rows and use **Export … selected** to download a JSON file with rule IDs, revisions and SHA-256 metadata.
3. On **Overview**, check the rule count, validation coverage, severity distribution and recent rules. Switch between **7d**, **14d** and **30d**. Choose a bar and follow its date badge to the UTC creation-date filter. Follow a validation or severity entry to its filtered list. Use Library or Studio for import and authoring.
4. Press **Ctrl+K** or **⌘K** to open the command palette. Search for a rule or command and use arrow keys and **Enter**. Use the header theme switch, reload, and verify that your choice persists in that browser. On a narrow viewport, verify the navigation, table actions and comparison panes are still reachable.

## Stars and deletion

1. Click the star on a disposable rule's Library row. It fills yellow and the rule appears under **Starred rules**. Reload, test the Light and Dark themes, and verify the star remains yellow in the Library and Studio. Click again to clear the star.
2. In the Library, check the box on the left of the disposable rule's row. **Delete 1 selected** appears beside **Export 1 selected**. Clear the checkbox to confirm both actions disappear. Select the rule again, open deletion, and choose **Cancel** first. Reopen the confirmation and choose **Delete rule**. For multiple checked rows, the confirmation names the full selection.
3. Reload. The rule should disappear from the active Library, Starred rules, command search, and Overview counts. The old Studio link still opens its revisions in read-only mode. A remaining duplicate can still follow its source link.
4. To restore a deleted import, import the exact original bytes using the same original filename. Its UUID and history return, with the star cleared. For the example above, pick the bundled file again and enter `manual-qa-inventory.yml`. The current app supports reimport recovery for imported rules.
5. To test deletion across pages, use a disposable database with more than 15 active rules. Open the unfiltered Library, check the header checkbox, choose **Select all … rules**, and click **Delete all … rules**. Check the total in the confirmation and cancel once to verify the Library is intact. Confirm in the disposable Library and verify empty active lists and working revision links. Export in whole-library selection mode covers the current page.

## Local API and persistence

Open the [API reference](http://127.0.0.1:8000/docs). Use **Try it out** on `GET /api/health` for service status and on `GET /api/rules` to inspect filters, counts and paging. Copy the local UUID from the Studio URL for the rule-detail, history, logic and review GET endpoints. Compare rule IDs, exact YAML and hashes before and after a reload. An older revision keeps its own fields and tags. The API and frontend are served locally by FastAPI.

## Import lab evidence

1. Open [Lab runs](http://127.0.0.1:8000/#lab) and choose a marker pilot’s original `run.json` and `sysmon.evtx`. These private files come from the operator’s run folder. They are absent from Git.
2. Select **Import run**. Compare the ID, controller status, initial snapshot, preflight, final reset, guest UTC window, root PID and recorded channel count with the report. A clean file transfer does not establish attribution. Compare historical hashes with [[Windows Lab Controller]].
3. Reload. Download both originals and compare their SHA-256 values with the source pair. Reimport the unmodified originals and verify one history row. A different report under that same ID must leave the original intact.
4. In a disposable workspace, try a mismatched EVTX or omit it on a completed run. Both attempts should fail without a new row. A failed preflight with no capture should retain its report and show **Needs review**.
5. Run `Code/lab/m03/test-controller.ps1` for offline checks. Reserve real snapshot restoration, timeout, cancellation and clean reruns for the designated guest. See [[Development Setup]] and [[Test Cases]].

For a detection demo using a completed pilot pair, run the following on Windows from `Code/`, using your private run folder and output path. In **Detection runs**, choose **Demo · Windows lab marker** and upload the derived JSON.

```powershell
.\scripts\export_sysmon_process_create.ps1 -RunFolder 'C:\path\to\run-folder' -OutputFile 'C:\path\to\process-create.json'
```

## Automated verification

Run these from the `Code/` directory after [[Development Setup]].

```powershell
backend/.venv/Scripts/python.exe -B -m unittest discover -s backend/tests -v
npm.cmd --prefix frontend run build
backend/.venv/Scripts/python.exe -B scripts/validate_knowledge_base.py
backend/.venv/Scripts/python.exe -B -m unittest discover -s scripts -p 'test_*.py'
```

Use [[Test Cases]] for the recorded browser and backend results and [[Session Handover]] for the current build. Keep the guide in sync when a requirement gains a runnable entry point.
