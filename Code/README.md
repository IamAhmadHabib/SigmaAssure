# SigmaAssure application

Use this folder as the working directory for the application, the build and the tests. See [first-time setup](../README.md#run-the-application) for a fresh checkout.

| Directory | Start here |
| --- | --- |
| [backend](backend/) | [FastAPI routes](backend/main.py), [rule validation](backend/validation.py), [formal comparison](backend/formal_solver.py), [detection runs](backend/detection_runs.py), [tests](backend/tests/) |
| [frontend](frontend/) | [React workspace](frontend/src/App.tsx), [Library](frontend/src/RuleLibrary.tsx), [Studio](frontend/src/RuleStudio.tsx) |
| [fixtures](fixtures/) | [Inventory example](fixtures/rules/lab-inventory-downloads.yml) and [two synthetic events](fixtures/matcher/sysmon-process-create.json) |
| [lab](lab/) | [M03 controller and offline checks](lab/m03/README.md) |
| [scripts](scripts/) | Matcher setup, reference builders and documentation checks |

## Start on Windows

For the SDS walkthrough, double-click [Start-SDS-Demo.cmd](Start-SDS-Demo.cmd) on the presentation laptop. This opens three temporary workspaces from the local `data/sds-final/` snapshots. Run `.\Start-SDS-Demo.cmd --check` to check them without opening tabs. See the [presenter instructions](<../Project-Knowledge-Base/06 - Development/Development Setup.md#rehearse-the-sds-demonstration>).

Run `.\Start-SigmaAssure.cmd` and open [the default workspace](http://127.0.0.1:8000/). To use the existing local presentation library instead, run `.\Start-SigmaAssure.cmd preview` and open [the preview library](http://127.0.0.1:8766/#library). The preview requires the existing database on the presentation laptop. Each workspace saves edits to its own database. Stop the server with Ctrl+C.

The databases and verified matcher stay in the repository's local `data/` directory. Paths in historical verification records such as `fixtures/matcher/` resolve from this folder. For a walkthrough see the [manual test guide](<../Project-Knowledge-Base/07 - Testing/Feature Map and Manual Test Guide.md>).
