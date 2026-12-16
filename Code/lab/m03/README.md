# M03 Windows lab and execution controller

The host controller runs a fixed marker check in the isolated Windows guest, exports the Sysmon EVTX before rollback and writes a `run.json` record. It requires an explicit lab VM via `-Vmx` or `SIGMAASSURE_VMX`. Restoring `clean-baseline` discards changes since that snapshot. Arbitrary test commands are disabled.

Open **Lab runs** in the local app and import both originals from the same folder. Reviewing evidence needs no VM. The inspector checks file consistency. M04 will handle event attribution.

The owning documentation, lab configuration, run contract and first verified runs are in the vault note [Windows Lab Controller](<../../../Project-Knowledge-Base/04 - Modules/Windows Lab Controller.md>).

| Path | Purpose |
| --- | --- |
| `run-m03.ps1` | Host run controller (VMware `vmrun`) |
| `guest-runner.ps1` | Guest-side phases, copied into the VM on every run |
| `controller-checks.ps1` | Marker parameters, preflight and rollback checks |
| `test-controller.ps1` | Offline script checks without guest access |
| `save-guest-password.ps1` | Stores the guest account password DPAPI-encrypted on the host |
| `setup/` | Guest Sysmon setup, lab account and host tool check |
| `records/` | Recorded guest configuration and the pinned Sysmon config |

Run evidence is written to `C:\SigmaAssure\runs\<RUN_ID>\` and stays local.
