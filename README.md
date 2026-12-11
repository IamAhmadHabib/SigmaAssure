# SigmaAssure

SigmaAssure is a local project for authoring and evaluating Sigma detection rules. The first working slice imports one YAML rule at a time into a persistent, searchable library. It reports YAML syntax, pySigma structure and Windows process-creation profile eligibility separately.

## Run the application

Tested with Python 3.13 and Node 22.

```powershell
python -m venv backend/.venv
backend/.venv/Scripts/python -m pip install -r backend/requirements.txt
npm.cmd --prefix frontend ci
npm.cmd --prefix frontend run build
backend/.venv/Scripts/python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000
```

Open [the rule library](http://127.0.0.1:8000/). Try the lab example or import a local YAML file. The API docs are at [the local reference](http://127.0.0.1:8000/docs).

## Test and develop

```powershell
backend/.venv/Scripts/python -B -m unittest discover -s backend/tests -v
npm.cmd --prefix frontend run build
python -B scripts/validate_knowledge_base.py --allow-missing-local-documents
```

For frontend hot reload, run `npm.cmd --prefix frontend run dev` while the backend listens on port 8000. The Vite server proxies API requests locally. Local SQLite data is stored in the ignored data directory. Set `SIGMAASSURE_DB` to choose another file. [Development Setup](<Project-Knowledge-Base/06 - Development/Development Setup.md>) and [Session Handover](<Project-Knowledge-Base/09 - Project Memory/Session Handover.md>) contain current development context.
