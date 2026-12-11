# SigmaAssure

SigmaAssure is a local workbench for authoring and reviewing Sigma detection rules in Light or Dark. Overview charts library activity, validation coverage and severity. The Rule Library supports server-side filters, saved views, starred rules and JSON review export. Rule Studio places saved YAML alongside its properties and provides dedicated validation, a clickable condition tree and side-by-side revision comparison.

## Run the application

Tested with Python 3.13 and Node 22.

```powershell
python -m venv backend/.venv
backend/.venv/Scripts/python -m pip install -r backend/requirements.txt
npm.cmd --prefix frontend ci
npm.cmd --prefix frontend run build
backend/.venv/Scripts/python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000
```

Open the local [Overview](http://127.0.0.1:8000/) for library metrics. Go to **Rule Library** or **Rule Studio** to create and import rules. The Studio picker searches and pages the full active library by title, filename or Sigma ID. Press **Ctrl+K** (or **⌘K**) to find a rule or command.

In the Library, choose **Import folder → Choose folder** to validate YAML rules in a local SigmaHQ rules directory and its subfolders. The progress bar shows files processed and percentage complete. The report shows **Passed**, **Outside profile** and **Failed**, with diagnostics and links to original revisions. **Download report** saves the results as JSON. The v4 static profile adds `base64offset|contains` and `fieldref`. [Folder import walkthrough](<Project-Knowledge-Base/07 - Testing/Feature Map and Manual Test Guide.md#bulk-import-from-sigmahq>)

In Studio, **Edit YAML** opens a draft for validation and saving. **Duplicate** creates a separately identified rule from the selected revision and links to its source. Use **History** to open an older revision and **Compare revisions** to see YAML changes. Choose **Only changed lines** to collapse unchanged context. [Local API reference](http://127.0.0.1:8000/docs)

Use **Validation** on a saved revision, or expand **Field mapping and ATT&CK** after validating a draft. The review shows declared fields against Sysmon Process Create and checks technique tags against the bundled Enterprise ATT&CK release. [Studio walkthrough](<Project-Knowledge-Base/04 - Modules/Rule Engineering Studio.md>)

Select rules using the Library checkboxes. **Delete … selected** appears beside Export. In the unfiltered Library, selecting the page lets you expand the selection to all active rules and confirm one deletion. The remove icon beside a saved view deletes its browser-local filter preset. [Module progress and manual test guide](<Project-Knowledge-Base/07 - Testing/Feature Map and Manual Test Guide.md>)

## Test and develop

After changing backend code, restart Uvicorn, reload the browser and open **Validation** for a saved rule. The running API documents the revision review route in its [local OpenAPI schema](http://127.0.0.1:8000/openapi.json).

```powershell
backend/.venv/Scripts/python -B -m unittest discover -s backend/tests -v
npm.cmd --prefix frontend run build
python -B scripts/validate_knowledge_base.py --allow-missing-local-documents
```

For frontend hot reload, run `npm.cmd --prefix frontend run dev` while the backend listens on port 8000. The Vite server proxies API requests locally. Local SQLite data is stored in the ignored data directory. Set `SIGMAASSURE_DB` to choose another file. [Development Setup](<Project-Knowledge-Base/06 - Development/Development Setup.md>) and [Session Handover](<Project-Knowledge-Base/09 - Project Memory/Session Handover.md>) contain current development context.
