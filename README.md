# SigmaAssure

SigmaAssure is a local workbench for authoring and reviewing Sigma detection rules. The Overview charts library activity and validation coverage. The Rule Library supports server-side filters, saved views, starred rules and JSON review export. Rule Studio shows YAML, validation, conditions, immutable history and side-by-side version differences.

## Run the application

Tested with Python 3.13 and Node 22.

```powershell
python -m venv backend/.venv
backend/.venv/Scripts/python -m pip install -r backend/requirements.txt
npm.cmd --prefix frontend ci
npm.cmd --prefix frontend run build
backend/.venv/Scripts/python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000
```

Open the local [Overview](http://127.0.0.1:8000/) and choose **Rule Library** or **Rule Studio**. Press **Ctrl+K** (or **⌘K**) to find a rule or command. Choose **New rule** to write a rule, **Import** to bring in YAML, or **Open sample rule** to try the bundled training example.

In Studio, **Edit YAML** opens a draft for validation and saving. **Duplicate** creates a separately identified rule from the selected revision and links to its source. Use **History** to open an older revision and **Compare revisions** to see YAML changes. The API docs are at [the local reference](http://127.0.0.1:8000/docs).

## Test and develop

After changing backend code, restart Uvicorn and reload the browser. The [health response](http://127.0.0.1:8000/api/health) lists the capabilities of the process serving that tab. The Studio uses `fixture_replay` to enable replay.

```powershell
backend/.venv/Scripts/python -B -m unittest discover -s backend/tests -v
npm.cmd --prefix frontend run build
python -B scripts/validate_knowledge_base.py --allow-missing-local-documents
```

For frontend hot reload, run `npm.cmd --prefix frontend run dev` while the backend listens on port 8000. The Vite server proxies API requests locally. Local SQLite data is stored in the ignored data directory. Set `SIGMAASSURE_DB` to choose another file. [Development Setup](<Project-Knowledge-Base/06 - Development/Development Setup.md>) and [Session Handover](<Project-Knowledge-Base/09 - Project Memory/Session Handover.md>) contain current development context.
