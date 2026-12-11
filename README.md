# SigmaAssure

SigmaAssure is a local project for authoring and evaluating Sigma detection rules. The Rule Library charts validation outcomes and recent activity. It reports YAML syntax, pySigma structure and Windows process-creation profile eligibility independently. Saved edits retain their earlier revisions for side-by-side comparison and fixture replay.

## Run the application

Tested with Python 3.13 and Node 22.

```powershell
python -m venv backend/.venv
backend/.venv/Scripts/python -m pip install -r backend/requirements.txt
npm.cmd --prefix frontend ci
npm.cmd --prefix frontend run build
backend/.venv/Scripts/python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000
```

Open [the rule library](http://127.0.0.1:8000/). Choose **New rule** to write a detection or **Import rule** to bring in a YAML file. Select an existing rule and choose **Edit YAML**, then **Validate** and **Save revision**. Use **History** or **Compare revisions** to view the changes. The API docs are at [the local reference](http://127.0.0.1:8000/docs).

## Instructor demo

Open [Rule Studio](http://127.0.0.1:8000/#studio) and select **Compare revisions**. The broad Lab Inventory rule passes one of two synthetic cases. The Downloads-only rule passes both. Select **Program Files launch** to inspect the event and the rule's field checks. The [Studio walkthrough](<Project-Knowledge-Base/04 - Modules/Rule Engineering Studio.md>) records the inputs and the remaining matcher work.

## Test and develop

```powershell
backend/.venv/Scripts/python -B -m unittest discover -s backend/tests -v
npm.cmd --prefix frontend run build
python -B scripts/validate_knowledge_base.py --allow-missing-local-documents
```

For frontend hot reload, run `npm.cmd --prefix frontend run dev` while the backend listens on port 8000. The Vite server proxies API requests locally. Local SQLite data is stored in the ignored data directory. Set `SIGMAASSURE_DB` to choose another file. [Development Setup](<Project-Knowledge-Base/06 - Development/Development Setup.md>) and [Session Handover](<Project-Knowledge-Base/09 - Project Memory/Session Handover.md>) contain current development context.
