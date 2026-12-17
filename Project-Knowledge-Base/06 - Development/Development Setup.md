---
status: current
last-updated: 2026-12-17
tags:
  - sigmaassure
  - development
---

# Development Setup

## Documentation workspace

Open **Project-Knowledge-Base** as an Obsidian vault and start at [[Home]]. Open a PowerShell terminal at the repository root and run `Set-Location Code` once. Use this working directory for all commands below. The validator requires Python 3.11 or newer.

```powershell
python scripts/validate_knowledge_base.py
python -B -m unittest discover -s scripts -p 'test_*.py'
```

The validator uses the standard library. It checks frontmatter, WikiLinks, local Markdown links, navigation reachability and supplemental SRS identifiers. In a Git working copy, run the validator in staged mode to include source-versus-documentation warnings.

```powershell
python scripts/validate_knowledge_base.py --staged
```

The [SigmaAssure repository](https://github.com/IamAhmadHabib/SigmaAssure) uses `main`. The owner authorized the three current Word reports listed in [[Project Scope]] for `Reports/` on 14 December 2026, when the repository was private. Keep institutional originals local for future publication. The validator reads the existing SRS in `Reports/`. [[Project Scope]] also links the historical baseline files in `Resources/Archive/Baseline-Documents/`. See KI-11 in [[Known Issues]]. Use the following checks in a checkout missing the local originals.

```powershell
python scripts/validate_knowledge_base.py --allow-missing-local-documents
python -B -m unittest discover -s scripts -p 'test_*.py'
```

This mode permits only the two archived baseline files to be absent. Both modes require the current SRS and compare its identifiers.

The [first hosted check](https://github.com/IamAhmadHabib/SigmaAssure/actions/runs/48766242856) passed on 2026-12-11 for `acc560e`. Local verification of the same commit checked 40 notes with zero errors or warnings and passed all ten unit tests.

## Publish after each verified change

1. Update the affected Obsidian notes as part of the task. Review the staged diff for task scope, credentials and sensitive project material.
2. Run the relevant tests and the staged knowledge-base validator. Review the results before committing the change and its notes together. Apply this step to documentation-only work too.
3. Fetch the configured remote, check for new commits and preserve remote history. The owner permits either public or private repository visibility. Review every outgoing commit for public suitability when the remote is public. Push through the repository's branch rules. If the target branch requires a pull request, push the working branch and open the required pull request.
4. Confirm the pushed commit on GitHub and check the knowledge-base workflow. Record any failed check, pending review or sync blocker in [[Session Handover]] and the task report.

Complete these steps as part of each verified development or documentation task without a separate reminder. The GitHub workflow validates the published checkout on pushes and pull requests.

## Run the application

Use Python 3.13 and Node 22 for the verified Windows setup. Start in `Code/`. Double-click [Start-SigmaAssure.cmd](../../Code/Start-SigmaAssure.cmd) for port 8000 or run `.\Start-SigmaAssure.cmd preview` for the existing presentation database on port 8766. The launcher opens the browser after startup or reuses a workspace already running on the selected port. Startup errors remain visible in the console. Each mode uses its own saved library. Stop a newly launched server with Ctrl+C in its terminal. For a fresh checkout, use the following commands.

```powershell
python -m venv backend/.venv
backend/.venv/Scripts/python.exe -m pip install -r backend/requirements.txt
npm.cmd --prefix frontend ci
npm.cmd --prefix frontend run build
backend/.venv/Scripts/python.exe -m uvicorn backend.main:app --host 127.0.0.1 --port 8000
```

Open the local [Overview](http://127.0.0.1:8000/) or go directly to [Rule Library](http://127.0.0.1:8000/#library) and [Rule Studio](http://127.0.0.1:8000/#studio). For frontend hot reload, run `npm.cmd --prefix frontend run dev` with the backend running. Vite proxies requests to the loopback backend.

Existing SQLite workspaces migrate to schema 11 on startup. The application retains prior corpus, matcher and formal evidence and adds original M03 reports and captures. Stars live with rule records. Saved views and theme preferences stay in the browser. See [[Database Design]].

Install the pinned backend requirements before starting M02. `z3-solver==4.15.4.0` provides the local Z3 4.15.4 engine. The comparison workflow and semantic fixture tests run on the host against saved rule text. See [[Test Cases]] and [[Feature Map and Manual Test Guide]].

For M01 matcher verification on Windows x64, run `backend/.venv/Scripts/python -B -m scripts.install_pinned_matcher`. The setup command verifies the official release ZIP and the executable before installing it under the repository’s ignored `data/tools/chainsaw` directory. Use `--archive <zip-path>` to install from the exact saved release asset. The host can select that exact binary from another path using `SIGMAASSURE_CHAINSAW`. Normal API requests use local files and the shipped synthetic probe. See [[API Architecture]] and [[Test Cases]].

The same executable supports [[Offline Detection Runs]]. Use **Detection runs** with the [benign Sysmon JSON file](../../Code/fixtures/matcher/sysmon-process-create.json) and a saved rule. The application persists the uploaded file in SQLite. Use a disposable database for QA and keep local evidence exports with the corresponding run records. See [[Feature Map and Manual Test Guide]].

Run `backend/.venv/Scripts/python.exe -B -m unittest discover -s backend/tests -v` and the frontend build before publishing. The SQLite file defaults to the ignored data directory. Set `SIGMAASSURE_DB` to an alternate path for isolated test data. Read [[Technology Stack]] for lockfiles and [[Testing Strategy]] for evidence work.

After updating the backend, restart the local Uvicorn process from the same checkout before verification. An older process can read the newly built frontend files while still serving its original routes. Verify the revision review route in the [same origin's OpenAPI schema](http://127.0.0.1:8000/openapi.json), then reload the app and open **Validation** for a saved rule in Chrome. Inspect the page's Network and Console panels. The restart can reuse the existing database.

For **Compare rule logic**, the same origin's OpenAPI schema must expose `budget_scope` on `POST /api/rules/formal-comparisons` for the 15-second checks. A 422 that mentions both a 5,000 ms maximum and an extra `budget_scope` field identifies an older server. Restart that preview with its existing database, reload, and retry the comparison. See [[Test Cases]].

After a profile upgrade, wait for Uvicorn to finish assessing saved revisions. Check that [local health](http://127.0.0.1:8000/api/health) reports `windows-process-creation-v4` before reloading. A large library may need a longer first startup for each profile version. Use a separate `SIGMAASSURE_DB` for reimport and whole-library deletion tests. See [[Test Cases]].

## Rehearse the SDS demonstration

On the prepared laptop run `.\Start-SDS-Demo.cmd` from `Code/`. The launcher opens three browser tabs backed by disposable copies of the local SDS records. It needs the Python environment, the built client and `data/sds-final/dbsig.db`, `dbm03.db` and `dbm09.db` at the repository root. The snapshots stay off GitHub. The launcher uses three free loopback ports and prints the URLs. If a browser tab does not open, use its printed URL. Keep the terminal open until discussion ends. Press Enter there to stop the servers and discard the copies. No VM is needed.

Run `.\Start-SDS-Demo.cmd --check` for a quick check without opening a browser. The regular `preview` launcher has the rule library but separate run histories. Use the three demo tabs for slide 17.

For panel questions about automated testing, double-click [Start-SDS-Tests.cmd](../../Code/Start-SDS-Tests.cmd). Choose a shortcut, browse the tests by backend module, or run the full current backend suite. **Show timeout handling** runs the deterministic expired-budget test and explains the expected Unresolved result. The historical 58-method rehearsal remains recorded in [[Test Cases]]. Test runs use fresh temporary databases. The Chainsaw shortcut uses the pinned local executable.

| Presenter | Tab | What to show in 70 seconds |
| --- | --- | --- |
| Ahmad | Rule Studio | Show **Overview** with 1,203 rules and reopen the first recent Xwizard rule. Under **History**, compare revision 1 with latest. Severity changed from high to low. Close the diff. Under **Conditions**, select **Compare rule logic**, choose the same rule, set **Right revision** to **1** and click **Compare**. Explain why both exclusive regions are empty. |
| Zurriat | Lab runs | Identify this as the synthetic lab report. Show the file checks, rollback status and original capture link. Distinguish file integrity from event attribution. |
| Junaid | Detection runs | Show the separate inventory example. The second revision adds a folder condition. Record 1 still matches and record 2 no longer matches. Explain the proposed benchmark that holds the target rule fixed. |

Z3 can report **Unresolved** if the 1.8 s comparison budget expires. Show the timeout and retry once. If it persists, show the recorded Rule Studio result from `Reports/SigmaAssure Demo Screens.html`. Explain that the current query remains unresolved. See [[Known Issues]] KI-09 and [[Test Cases]].

Keep `Reports/SigmaAssure Demo Screens.html` in the same folder as `Reports/SigmaAssure SDS Presentation - Evaluation.pptx`. The viewer links on slides 7, 12 and 17 use that relative location. The viewer contains four full Chrome captures and ten SDS diagrams. Open the HTML in a browser and press **F** for full screen. Use the buttons for the recorded demonstration or select **SDS diagrams** for slides 5–13. Both use case figures are listed under slide 7. Click a picture to zoom. Arrow keys cycle through the selected group. The viewer has no external assets.

## Run the M03 Windows lab

**To inspect files only**, update the pinned Python packages, build the frontend and restart the API as above. Open [Lab runs](http://127.0.0.1:8000/#lab) with an operator-provided pair. No VMware installation or guest credentials are needed on the review computer. See [[Feature Map and Manual Test Guide]].

**On the dedicated lab host**, use [the host preparation script](../../Code/lab/m03/setup/0-host-download-sysmon.ps1) to stage the Sysmon archive and checked-in XML in the setup folder. Move the folder to the isolated guest and run [guest setup](../../Code/lab/m03/setup/1-guest-setup.ps1) and [lab account setup](../../Code/lab/m03/setup/2-guest-lab-user.ps1). Installation checks the binary and configuration hashes against the pilot pins. If the upstream ZIP changes, use the recorded release or review and version a new baseline. Confirm the host-only network, VMware Tools, running service, active configuration and clean state before taking `clean-baseline`. See [[Windows Lab Controller]].

```powershell
# Offline checks require no VM.
lab/m03/test-controller.ps1
# On the designated lab host only, with SIGMAASSURE_VMX set to its .vmx file
lab/m03/run-m03.ps1 -Vmx $env:SIGMAASSURE_VMX
```

The controller restores the designated guest to `clean-baseline` before and after the marker pilot. This discards subsequent changes. It accepts `-Vmx` or `SIGMAASSURE_VMX` and prompts for the lab credential unless one is configured locally. Evidence stays in `C:\SigmaAssure\runs\<RUN_ID>\`. Leave live reruns, including cancellation and recovery checks, to the lab operator.

## Planned application prerequisites

- Record the next guest build, active Sysmon configuration and transport evidence alongside each reviewed baseline.
- Verify the first approved benign baseline with M05 and M04. Keep heavy inference separate from guest tests.
- Keep Ollama optional. Measure the chosen 3B or 7B model locally using the same draft fixtures. [[AI Integration]] owns settings and model selection.

Use [[Coding Standards]], [[Testing Strategy]] and [[Current Project State]] when onboarding.
