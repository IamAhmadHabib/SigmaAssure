---
status: in-progress
last-updated: 2026-12-13
tags:
  - sigmaassure
  - modules
  - m03
  - lab
---

# Windows Lab Controller

M03 owner: Syed Zurriat Hussain. This note owns the controlled Windows guest, its reset contract and the host-side run controller. The first milestone is one repeatable run from a clean snapshot whose original Sysmon EVTX, run ID and time window can be handed to M04. See [[Module Overview]] and ADR-025 in [[Architecture Decision Records]].

## Requirement status

| Requirement | Status | Evidence and gap |
| --- | --- | --- |
| FR-03.1 Isolated guest and clean checkpoint | Implemented and tested | Host-only guest with snapshot `clean-baseline`. Two runs restored it before and after execution. |
| FR-03.2 Allowlisted manifests through a guest-side runner | Partial | [Guest runner](../../lab/m03/guest-runner.ps1) executes the supplied command. The controller accepts any `-TestCommand`, so allowlisting waits for the approved M05 manifest (FR-05.1). |
| FR-03.3 Unique run IDs, timeouts, cancellation, sequential execution | Partial | Run IDs, a 60 s timeout and a host lock file work. Ctrl+C maps to `CANCELLED` with rollback in code but is not yet tested. |
| FR-03.4 Prerequisite and clean-state checks, separate infrastructure errors | Implemented and tested | Preflight passed on both runs. Four controller failures were recorded as `INFRA_ERROR` with reasons and the guest was restored. The `PREFLIGHT_FAILED` branch has not been triggered yet. |
| FR-03.5 Export before rollback and a clean next run | Implemented and tested | EVTX exported and hash-checked before rollback. The second run found no marker or run folder from the first. |

The module acceptance criterion in SRS §4.3 has two parts. Two successive runs did not inherit each other's artifacts. Safe cancellation is still untested.

## Lab configuration

| Item | Recorded value |
| --- | --- |
| Hypervisor | VMware Workstation 26.0.0 build-25388281 with `vmrun` guest operations |
| Guest | Windows 10 Pro 22H2, build 19045.6456, hostname `WIN-LAB01`, 2 vCPU, 4 GB RAM, 50 GB disk |
| Isolation | Host-only network adapter. Sound card and USB controller removed. Windows Update paused before the snapshot. |
| Snapshot | `clean-baseline`, captured with the guest running, so a reset takes about 10 s |
| Run account | Local `labuser` in Administrators and Event Log Readers. Guest operations run elevated. The password stays on the host, DPAPI-encrypted by [save-guest-password.ps1](../../lab/m03/save-guest-password.ps1). |
| Sysmon | v15.30, `Sysmon64.exe` SHA-256 `1A5186D20F3AC172036AE67838DFD2368767EE2FF2BC551E9DFBB8EAFDAAB551` |
| Sysmon config | SwiftOnSecurity export, schema 4.50, SHA-256 `055FEBC600E6D7448CDF3812307275912927A62B1F94D0D933B64B294BC87162`, confirmed active with `Sysmon64 -c`. [Pinned copy](../../lab/m03/records/sysmonconfig.xml) |
| Guest record | [lab-config.json](../../lab/m03/records/lab-config.json) |

`ProcessCreate` uses `onmatch="exclude"`. Every process start is logged except a fixed list of Windows background images and command lines, for example `conhost.exe`, `audiodg.exe`, `powercfg.exe` and several `svchost -k` services. Approved procedures must not depend on those processes.

The matcher used by M09 remains the project-pinned Chainsaw build from [[Development Setup]]. The lab setup does not install a separate matcher.

## Run contract

[run-m03.ps1](../../lab/m03/run-m03.ps1) runs on the host:

1. Allocate `RUN-<yyyyMMdd>-<HHmmss>-<6 hex>` from host local time.
2. Revert to `clean-baseline`, start the guest and wait for guest operations (300 s limit).
3. Copy the runner and `params.json` into `C:\Lab\runner\`. Each phase runs from a generated `.cmd` file so that no `vmrun` argument contains spaces or quotes.
4. **Preflight.** Sysmon64 running, Sysmon log readable, `C:\Lab\marker\` empty and no other folder in `C:\Lab\runs\`. Any failure gives `PREFLIGHT_FAILED` without execution.
5. **Execute.** `cmd.exe /c <test_command>` with `{RUN_ID}` substituted and `SIGMAASSURE_RUN_ID` set. The timeout kills the root process and gives `TIMED_OUT`. Start and end times use **guest UTC**, the same clock as Sysmon `UtcTime`.
6. Wait 10 s for Sysmon to flush. Export `Microsoft-Windows-Sysmon/Operational` with `wevtutil epl` and hash it in the guest.
7. Copy artifacts to `C:\SigmaAssure\runs\<RUN_ID>\`, hash them on the host and reject a guest and host EVTX hash mismatch.
8. Revert to `clean-baseline` in a `finally` block, then write `run.json`.

Statuses are `COMPLETED`, `TIMED_OUT`, `PREFLIGHT_FAILED`, `INFRA_ERROR` and `CANCELLED`. Each run folder holds `run.json`, the original `sysmon.evtx`, `preflight.json`, `execute.json`, `export.json`, `params.json` and the three phase `.cmd` files. Run evidence stays local under AGENTS.md and is referenced here by ID and hash.

## Verified runs

Both runs used the pipeline placeholder `placeholder-marker-v0`. It runs `mkdir C:\Lab\marker & echo {RUN_ID}> C:\Lab\marker\run.txt`. This is not an M05 oracle.

| Field | Run 1 | Run 2 |
| --- | --- | --- |
| Run ID | `RUN-20261213-010858-2c473e` | `RUN-20261213-011023-ae0240` |
| Status | COMPLETED | COMPLETED |
| Preflight | 4 of 4 passed | 4 of 4 passed, no run 1 marker or folder |
| Window, guest UTC | 2026-12-12T20:09:21.638Z to 20:09:21.878Z | 2026-12-12T20:10:44.484Z to 20:10:44.732Z |
| Test process, Sysmon EID 1 | `cmd.exe` PID 3340, ProcessGuid `{37cf95ac-a9f1-6b1d-6f01-000000000700}` | `cmd.exe` PID 4372, ProcessGuid `{37cf95ac-aa44-6b1d-6f01-000000000700}` |
| Exit code and marker | 0, marker holds its own run ID | 0, marker holds its own run ID |
| `sysmon.evtx` SHA-256 | `725CE4B63A789B4E9403FFB500F9D779A33831B921FF2FF721F4C7F432A6A801` | `A18637CDFB5EC0CA7BFA8E069F76D4974E5E65E309CF49C50F14C62CA0974468` |
| Events in export | 12,541 | 12,541 |
| Rollback | OK | OK |

Earlier attempts `RUN-20261213-010036-476920`, `-010204-6d7063`, `-010357-7ebeb2` and `-010644-eead77` are retained as `INFRA_ERROR` records from command-line quoting faults that were fixed before run 1. See [[Test Cases]].

## Handoffs

**M04.** Use `sysmon.evtx` with `run.json`. The export contains the whole Sysmon channel, so filter by `time_window_utc` plus the 10 s flush. `execution.root_process_id` is the test's `cmd.exe`, whose parent is the runner's `powershell.exe`. Controller helper processes also carry the run ID (`vmtoolsd.exe → cmd.exe /c C:\Lab\runner\<RUN_ID>-<phase>.cmd → powershell.exe … guest-runner.ps1`). They identify the run but are not test behavior.

**M05.** The controller currently takes `manifest_id`, a one-line `test_command` and `timeout_sec`. Agree the oracle step format, the two benign cases and any marker path outside `C:\Lab\marker\` so the clean-state check covers it. A `verify` phase is planned between execute and export.

## Open work

- Test cancellation and the `PREFLIGHT_FAILED` branch.
- Enforce approved M05 manifests instead of a free command (FR-03.2, SEC-01).
- Add the M05 `verify` phase and run both approved cases twice from `clean-baseline`.
- Optionally export only the run window. The export currently takes about 45 s because it also counts events.
- Link `run.json` to the M10 evidence store. See [[Pending Tasks]].
