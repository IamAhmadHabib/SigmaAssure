---
status: in-progress
last-updated: 2026-12-17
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
| FR-03.1 Isolated guest and clean checkpoint | Implemented for the pilot | Zurriat reported two resets before and after runs on the host-only guest. Check the target and network on the lab host before repeating. |
| FR-03.2 Allowlisted manifests | Partial | The original script accepted free text. Host and [guest](../../Code/lab/m03/guest-runner.ps1) now limit execution to the fixed marker pilot. The approved M05 manifest and verification phase remain open. |
| FR-03.3 IDs, timeouts, cancellation and sequencing | Partial | Per-VM lock and bounded marker timeout. Offline tests include simulated cancellation and timeout. Live Ctrl+C, a stalled VMware operation and a clean subsequent run still need verification. |
| FR-03.4 Prerequisites and clean state | Implemented for the pilot | Two reported preflights passed. Recorded infrastructure failures are distinct. Revised checks reject a stale marker or mismatched XML offline. Exercise the negative branch on the VM. |
| FR-03.5 Export and rollback | Implemented for the pilot | Owner reported two matching EVTX transfers and a clean second run. Failed rollback now records `INFRA_ERROR`. Repeat live on this version. |

SRS §4.3 requires successive clean runs and safe cancellation. The first two live results below belong to Zurriat’s original controller revision `802db9a`. The integration tests in [[Test Cases]] used an offline transport substitute. Full acceptance remains open.

## Lab configuration

| Item | Recorded value |
| --- | --- |
| Hypervisor | VMware Workstation 26.0.0 build-25388281 with `vmrun` guest operations |
| Guest | Windows 10 Pro 22H2, build 19045.6456, hostname `WIN-LAB01`, 2 vCPU, 4 GB RAM, 50 GB disk |
| Isolation | Host-only network adapter. Sound card and USB controller removed. Windows Update paused before the snapshot. |
| Snapshot | `clean-baseline`, captured with the guest running, so a reset takes about 10 s |
| Run account | Local `labuser` in Administrators and Event Log Readers. Guest operations run elevated. The password stays on the host, DPAPI-encrypted by [save-guest-password.ps1](../../Code/lab/m03/save-guest-password.ps1). |
| Sysmon | v15.30, `Sysmon64.exe` SHA-256 `1A5186D20F3AC172036AE67838DFD2368767EE2FF2BC551E9DFBB8EAFDAAB551` |
| Sysmon config | SwiftOnSecurity export, schema 4.50, SHA-256 `055FEBC600E6D7448CDF3812307275912927A62B1F94D0D933B64B294BC87162`, confirmed active with `Sysmon64 -c`. [Pinned copy](../../Code/lab/m03/records/sysmonconfig.xml) |
| Guest record | [lab-config.json](../../Code/lab/m03/records/lab-config.json) |

`ProcessCreate` uses `onmatch="exclude"`. Every process start is logged except a fixed list of Windows background images and command lines, for example `conhost.exe`, `audiodg.exe`, `powercfg.exe` and several `svchost -k` services. Approved procedures must not depend on those processes.

The matcher used by M09 remains the project-pinned Chainsaw build from [[Development Setup]]. The lab setup does not install a separate matcher.

## Run contract

[run-m03.ps1](../../Code/lab/m03/run-m03.ps1) is host-only. ADR-026 restricts the old command interface. Supply the dedicated lab VM explicitly and confirm isolation before starting. The operation restores a snapshot and discards changes made since it was taken.

1. Allocate `RUN-<yyyyMMdd>-<HHmmss>-<6 hex>` from host local time. Hold an exclusive lock beside the selected VMX across all output folders.
2. Revert to `clean-baseline`, start the guest and wait for guest operations (300 s limit).
3. Copy the guest runner and [checks](../../Code/lab/m03/controller-checks.ps1) to the guest. The two script hashes are part of the report. The host sends only the marker ID, run ID and bounded timeout as parameters after a successful preflight.
4. **Preflight** checks the running service, readable log, clean marker folder, no previous runs and the on-disk Sysmon XML hash. The host checks the ID and prerequisites before execution. Verify the active service configuration separately. A file digest alone cannot establish active settings.
5. **Execute** writes the current run ID to the fixed marker file. The permitted marker timeout is 1–60 seconds. Record the root PID, marker result and guest UTC start and end. This checks the transport only. Independent outcome evidence belongs to M05.
6. Wait 10 s for Sysmon to flush. Export `Microsoft-Windows-Sysmon/Operational` with `wevtutil epl` and hash it in the guest.
7. Copy artifacts to `C:\SigmaAssure\runs\<RUN_ID>\`, hash them on the host and reject a guest and host EVTX hash mismatch.
8. Attempt rollback in `finally` and write `run.json`. A failed rollback records `INFRA_ERROR` with the previous outcome. Any non-completed outcome returns an error to the caller. A host crash or blocked VMware process can still prevent finalization.

Statuses are `COMPLETED`, `TIMED_OUT`, `PREFLIGHT_FAILED`, `INFRA_ERROR` and `CANCELLED`. Successful runs retain the report, `sysmon.evtx`, per-phase JSON, parameters and wrappers. Failed runs may lack later files. Keep the entire folder private on the lab host.

## Owner-reported runs before integration

Both runs used `placeholder-marker-v0`. The files remain on the lab laptop. Compare the IDs and hashes below when the originals arrive.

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

## Workspace evidence handoff

Use **Lab runs** at [the local workspace](http://127.0.0.1:8000/#lab). Choose the unmodified `run.json` and `sysmon.evtx` from the same run and click **Import run**. A failed attempt without EVTX may be retained as a report alone. An import freezes the original bytes for that ID. Review a complete folder before importing it.

The API accepts the original marker reports and the updated `sigmaassure-m03-marker-v1` contract. It compares phase IDs, the execution window, the channel, export size, file signatures and the guest and host EVTX digests. Review warnings cover missed prerequisites, a bad reset, an absent marker, collector problems and unsuccessful statuses. The import stores the whole-channel bytes. The event count comes from the report. No event parsing, attribution, detection, trust decision or M05 verdict occurs here.

See [[API Architecture]], [[Database Design]] and [[Feature Map and Manual Test Guide]]. Never commit a VM, lab login, raw run folder or log.

On 17 December, both completed pilot pairs were verified and saved in the default local workspace. Both downloads matched each original byte for byte. The [local export helper](../../Code/scripts/export_sysmon_process_create.ps1) produced separate window-filtered Process Create JSON files for [[Offline Detection Runs]]. Each yielded one marker-rule match among two events. Keep the derived JSON private with the original capture.

## Handoffs

**M04.** Use `sysmon.evtx` with `run.json`. The export contains the whole Sysmon channel, so filter by `time_window_utc` plus the 10 s flush. `execution.root_process_id` is the test's `cmd.exe`, whose parent is the runner's `powershell.exe`. Controller helper processes also carry the run ID (`vmtoolsd.exe → cmd.exe /c C:\Lab\runner\<RUN_ID>-<phase>.cmd → powershell.exe … guest-runner.ps1`). They identify the run but are not test behavior.

**M05.** Junaid and Zurriat must agree on the reviewed schema and independent outcome step. Keep the marker as a transport check. Any new procedure requires explicit review, bounded parameters and dedicated guest-side logic.

## Open work

- Repeat both clean runs on the integrated revision. Exercise live cancellation, timeout, preflight rejection and reset recovery. Verify isolation and the next clean run.
- Implement the approved M05 manifest contract and record independent effect evidence (FR-03.2, SEC-01).
- Add the M05 `verify` phase and run both approved cases twice from `clean-baseline`.
- Optionally export only the run window. The export currently takes about 45 s because it also counts events.
- Establish process attribution and link independent effect evidence for the verified pilot pairs. See [[Pending Tasks]].
