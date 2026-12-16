# SigmaAssure M03 - HOST check (run on the laptop, normal PowerShell).
#   Set-ExecutionPolicy -Scope Process Bypass -Force; .\3-host-setup.ps1
# Checks the tools the M03 controller needs and records their versions.
# The matcher is NOT installed here: M09 uses the project's pinned Chainsaw build,
# installed with `python -B -m scripts.install_pinned_matcher` (see Development Setup).

$ErrorActionPreference = 'Stop'
$Root = 'C:\SigmaAssure'
New-Item -ItemType Directory -Force "$Root\runs" | Out-Null

$vmrun = @('C:\Program Files\VMware\VMware Workstation\vmrun.exe',
           'C:\Program Files (x86)\VMware\VMware Workstation\vmrun.exe') |
         Where-Object { Test-Path $_ } | Select-Object -First 1
"vmrun  : " + $(if ($vmrun) { $vmrun } else { 'NOT FOUND - install VMware Workstation' })
foreach ($c in 'python', 'git') {
    $cmd = Get-Command $c -ErrorAction SilentlyContinue
    "$c : " + $(if ($cmd) { & $c --version } else { 'NOT FOUND' })
}

[ordered]@{
    recorded_at    = (Get-Date).ToString('o')
    vmware_version = if ($vmrun) { (Get-Item $vmrun).VersionInfo.ProductVersion } else { $null }
    vmrun_path     = $vmrun
} | ConvertTo-Json | Tee-Object "$Root\host-tools.json"
Write-Host "`nSaved $Root\host-tools.json" -ForegroundColor Green
