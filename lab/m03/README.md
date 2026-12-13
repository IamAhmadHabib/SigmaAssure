# M03 Windows lab and execution controller

Host-side scripts that run one approved command in the controlled Windows guest from the `clean-baseline` snapshot, export the Sysmon EVTX before rollback and write a `run.json` record.

The owning documentation, lab configuration, run contract and first verified runs are in the vault note [Windows Lab Controller](<../../Project-Knowledge-Base/04 - Modules/Windows Lab Controller.md>).

| Path | Purpose |
| --- | --- |
| `run-m03.ps1` | Host run controller (VMware `vmrun`) |
| `guest-runner.ps1` | Guest-side phases, copied into the VM on every run |
| `save-guest-password.ps1` | Stores the guest account password DPAPI-encrypted on the host |
| `setup/` | Guest Sysmon setup, lab account and host tool check |
| `records/` | Recorded guest configuration and the pinned Sysmon config |

Run evidence is written to `C:\SigmaAssure\runs\<RUN_ID>\` and stays local.
