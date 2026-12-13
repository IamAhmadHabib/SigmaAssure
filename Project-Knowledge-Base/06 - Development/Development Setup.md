---
status: current
last-updated: 2026-12-13
tags:
  - sigmaassure
  - development
---

# Development Setup

## Documentation workspace

Open **Project-Knowledge-Base** as an Obsidian vault and start at [[Home]]. Run the validator from the project root with Python 3.11 or newer.

```powershell
python scripts/validate_knowledge_base.py
python -B -m unittest discover -s scripts -p 'test_*.py'
```

The validator uses the standard library. It checks frontmatter, WikiLinks, local Markdown links, navigation reachability and supplemental SRS identifiers. In a Git working copy, run the validator in staged mode to include source-versus-documentation warnings.

```powershell
python scripts/validate_knowledge_base.py --staged
```

The private [SigmaAssure repository](https://github.com/IamAhmadHabib/SigmaAssure) uses `main` as its initial branch. The four institutional originals listed in [[Project Scope]] contain student identifiers and stay in the local workspace. Git ignores these files, local agent tooling and personal Obsidian settings. In a checkout without the Word originals, run the same vault and test checks used by GitHub Actions:

```powershell
python scripts/validate_knowledge_base.py --allow-missing-local-documents
python -B -m unittest discover -s scripts -p 'test_*.py'
```

This mode allows only the four known local Word paths to be absent. It reports when the SRS identifier comparison is skipped. In a workspace with the originals, use the full validator.

The [first hosted check](https://github.com/IamAhmadHabib/SigmaAssure/actions/runs/48766242856) passed on 2026-12-11 for `acc560e`. Local verification of the same commit checked 40 notes with zero errors or warnings and passed all ten unit tests.

## Publish after each verified change

1. Update the affected Obsidian notes as part of the task. Review the staged diff for task scope, credentials and sensitive project material.
2. Run the relevant tests and the staged knowledge-base validator. Review the results before committing the change and its notes together. Apply this step to documentation-only work too.
3. Fetch the configured remote, check for new commits and preserve remote history. Push through the repository's branch rules. If the target branch requires a pull request, push the working branch and open the required pull request.
4. Confirm the pushed commit on GitHub and check the knowledge-base workflow. Record any failed check, pending review or sync blocker in [[Session Handover]] and the task report.

Complete these steps as part of each verified development or documentation task without a separate reminder. The GitHub workflow validates the published checkout on pushes and pull requests.

## Run the application

Use Python 3.13 and Node 22 for the verified Windows setup. Start from the repository root.

```powershell
python -m venv backend/.venv
backend/.venv/Scripts/python.exe -m pip install -r backend/requirements.txt
npm.cmd --prefix frontend ci
npm.cmd --prefix frontend run build
backend/.venv/Scripts/python.exe -m uvicorn backend.main:app --host 127.0.0.1 --port 8000
```

Open the local [Overview](http://127.0.0.1:8000/) or go directly to [Rule Library](http://127.0.0.1:8000/#library) and [Rule Studio](http://127.0.0.1:8000/#studio). For frontend hot reload, run `npm.cmd --prefix frontend run dev` with the backend running. Vite proxies requests to the loopback backend.

Existing SQLite workspaces migrate to schema 10 on startup. The additional tables store corpus verification, matcher load evidence, formal comparisons and offline detection runs. Stars are stored with rule records. Saved views and the Light or Dark preference are stored in the current browser. See [[Database Design]] and [[Rule Engineering Studio]].

Install the pinned backend requirements before starting M02. `z3-solver==4.15.4.0` provides the local Z3 4.15.4 engine. The comparison workflow and semantic fixture tests run on the host against saved rule text. See [[Test Cases]] and [[Feature Map and Manual Test Guide]].

For M01 matcher verification on Windows x64, run `backend/.venv/Scripts/python -B -m scripts.install_pinned_matcher`. The setup command verifies the official release ZIP and the executable before installing it under the ignored `data/tools/chainsaw` directory. Use `--archive <zip-path>` to install from the exact saved release asset. The host can select that exact binary from another path using `SIGMAASSURE_CHAINSAW`. Normal API requests use local files and the shipped synthetic probe. See [[API Architecture]] and [[Test Cases]].

The same executable supports [[Offline Detection Runs]]. Use **Detection runs** with the [benign Sysmon JSON file](../../fixtures/matcher/sysmon-process-create.json) and a saved rule. The application persists the uploaded file in SQLite. Use a disposable database for QA and keep local evidence exports with the corresponding run records. See [[Feature Map and Manual Test Guide]].

Run `backend/.venv/Scripts/python.exe -B -m unittest discover -s backend/tests -v` and the frontend build before publishing. The SQLite file defaults to the ignored data directory. Set `SIGMAASSURE_DB` to an alternate path for isolated test data. Read [[Technology Stack]] for lockfiles and [[Testing Strategy]] for evidence work.

After updating the backend, restart the local Uvicorn process from the same checkout before verification. An older process can read the newly built frontend files while still serving its original routes. Verify the revision review route in the [same origin's OpenAPI schema](http://127.0.0.1:8000/openapi.json), then reload the app and open **Validation** for a saved rule in Chrome. Inspect the page's Network and Console panels. The restart can reuse the existing database.

After a profile upgrade, wait for Uvicorn to finish assessing saved revisions. Check that [local health](http://127.0.0.1:8000/api/health) reports `windows-process-creation-v4` before reloading. A large library may need a longer first startup for each profile version. Use a separate `SIGMAASSURE_DB` for reimport and whole-library deletion tests. See [[Test Cases]].

## Run the M03 Windows lab

The controlled guest runs under VMware Workstation. Follow the setup order in [[Windows Lab Controller]]. Run [the guest setup](../../lab/m03/setup/1-guest-setup.ps1) and [the lab account script](../../lab/m03/setup/2-guest-lab-user.ps1) inside the guest, switch to a host-only network and take the snapshot `clean-baseline`. Then save the guest password once on the host and run the controller.

```powershell
Set-ExecutionPolicy -Scope Process Bypass -Force
lab/m03/save-guest-password.ps1
lab/m03/run-m03.ps1
```

Set `SIGMAASSURE_VMX` or pass `-Vmx` when the `.vmx` file is outside the default VMware folder. Evidence is written to `C:\SigmaAssure\runs\<RUN_ID>\` and stays local.

## Planned application prerequisites

- Establish a local workspace for SQLite and lab artifacts. Record exact package pins, guest build, hypervisor, Sysmon source and Chainsaw hashes.
- Run the first benign Windows capture separately from inference. Record repeatable capture/import instructions after verifying them.
- Keep Ollama optional. Measure the chosen 3B or 7B model locally using the same draft fixtures. [[AI Integration]] owns settings and model selection.

Use [[Coding Standards]], [[Testing Strategy]] and [[Current Project State]] when onboarding.
