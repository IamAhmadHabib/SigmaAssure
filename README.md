# SigmaAssure

## Where to start

| Folder | Contents |
| --- | --- |
| **[Code](Code/)** | Application, tests, sample inputs, lab controller and utilities. Run the software from here. |
| **[Reports](Reports/)** | Current Scope, SRS, SDS and supporting [verification records](Reports/Verification/). |
| **[Project-Knowledge-Base](Project-Knowledge-Base/)** | Project decisions, requirements and handover. Start at [Home](<Project-Knowledge-Base/00 - Index/Home.md>). |
| **[Resources](Resources/)** | Project planning and design references. The university guidelines, examples and earlier report copies are local. |
| **`data/`** | Local databases, backups, tools and archived test work. Excluded from Git. |

**SDS demonstration on the prepared laptop.** Double-click [Start-SDS-Demo.cmd](Code/Start-SDS-Demo.cmd) for Rule Studio, a synthetic lab report and a synthetic event comparison. Edits last until you press Enter in the launcher. See the [team walkthrough](<Project-Knowledge-Base/06 - Development/Development Setup.md#rehearse-the-sds-demonstration>).

**Regular use.** Double-click [Start-SigmaAssure.cmd](Code/Start-SigmaAssure.cmd) to open [the default workspace](http://127.0.0.1:8000/). Run `.\Code\Start-SigmaAssure.cmd preview` for the [saved presentation library](http://127.0.0.1:8766/). Both modes save edits. Stop a newly launched server with Ctrl+C in its terminal.

## About the project

SigmaAssure is a local workbench for authoring and reviewing Sigma detection rules in Light or Dark. Overview charts library activity, validation coverage and severity. The Rule Library supports server-side filters, saved views, starred rules and JSON review export. Rule Studio places saved YAML alongside its properties and provides dedicated validation, a clickable condition tree and side-by-side revision comparison.

## Run the application

Tested with Python 3.13 and Node 22. Begin in the repository root. Run all subsequent command blocks inside `Code/`.

```powershell
Set-Location Code
python -m venv backend/.venv
backend/.venv/Scripts/python -m pip install -r backend/requirements.txt
npm.cmd --prefix frontend ci
npm.cmd --prefix frontend run build
backend/.venv/Scripts/python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000
```

Open the local [Overview](http://127.0.0.1:8000/) for library metrics. Go to **Rule Library** or **Rule Studio** to create and import rules. The Studio picker searches and pages the full active library by title, filename or Sigma ID. Press **Ctrl+K** (or **⌘K**) to find a rule or command.

In [Lab runs](http://127.0.0.1:8000/#lab), select the original `run.json` and `sysmon.evtx` from one M03 pilot folder. The app checks the transfer, stores the pair locally and shows the guest window, process ID, preflight and rollback. A failed attempt can be recorded with just its report. Review works without VMware. Event attribution remains pending. See the [Windows lab guide](<Project-Knowledge-Base/04 - Modules/Windows Lab Controller.md>).

In **Rule Library → Import folder**, choose the pinned SigmaHQ snapshot to verify the `rules/windows/process_creation` directory. The app checks file paths and hashes before import and checks each file again as it saves it. Other folders can be imported with reported provenance. Select **Check matcher load** when import finishes to measure the saved revisions against pinned Chainsaw. **Download report** exports source verification, static validation and matcher evidence. [Folder import walkthrough](<Project-Knowledge-Base/07 - Testing/Feature Map and Manual Test Guide.md#bulk-import-from-sigmahq>)

Install the verified Chainsaw 2.16.5 Windows x64 binary once in a separate terminal opened in `Code/` to enable the matcher load inventory.

```powershell
backend/.venv/Scripts/python -B -m scripts.install_pinned_matcher
```

In Studio, **Edit YAML** opens a draft for validation and saving. **Duplicate** creates a separately identified rule from the selected revision and links to its source. Use **History** to open an older revision and **Compare revisions** to see YAML changes. Choose **Only changed lines** to collapse unchanged context. [Local API reference](http://127.0.0.1:8000/docs)

Use **Validation** on a saved revision to inspect independent Sigma and Chainsaw results. Run **Check matcher load** there if the revision has no result. **Field mapping and ATT&CK** checks declared fields against Sysmon Process Create and tags against the bundled Enterprise ATT&CK catalog. [Studio walkthrough](<Project-Knowledge-Base/04 - Modules/Rule Engineering Studio.md>)

In **Conditions**, choose **Compare rule logic** to select a second saved rule and revision. Z3 compares their match sets within the published process-creation domain. The result includes individual, shared and exclusive queries with abstract witnesses where available. **Download evidence** saves the result, and the local API can retrieve it by comparison ID. [Offline comparison walkthrough](<Project-Knowledge-Base/07 - Testing/Feature Map and Manual Test Guide.md#offline-rule-comparison>)

Select rules using the Library checkboxes. **Delete … selected** appears beside Export. In the unfiltered Library, selecting the page lets you expand the selection to all active rules and confirm one deletion. The remove icon beside a saved view deletes its browser-local filter preset. [Module progress and manual test guide](<Project-Knowledge-Base/07 - Testing/Feature Map and Manual Test Guide.md>)

## Test and develop

Use a terminal in `Code/`. The application reads its databases and matcher from the repository's existing `data/` directory.

After changing backend code, restart Uvicorn, reload the browser and open **Validation** for a saved rule. The running API documents the revision review route in its [local OpenAPI schema](http://127.0.0.1:8000/openapi.json).

```powershell
backend/.venv/Scripts/python -B -m unittest discover -s backend/tests -v
npm.cmd --prefix frontend run build
python -B scripts/validate_knowledge_base.py --allow-missing-local-documents
```

For frontend hot reload, run `npm.cmd --prefix frontend run dev` while the backend listens on port 8000. The Vite server proxies API requests locally. Local SQLite data is stored in the ignored data directory. Set `SIGMAASSURE_DB` to choose another file. [Development Setup](<Project-Knowledge-Base/06 - Development/Development Setup.md>) and [Session Handover](<Project-Knowledge-Base/09 - Project Memory/Session Handover.md>) contain current development context.
