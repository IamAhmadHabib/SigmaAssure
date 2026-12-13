# SigmaAssure M03 - guest-side runner.
# Copied into the VM by run-m03.ps1 for every run and called through vmrun.
# You never run this yourself. Each phase writes a JSON file to C:\Lab\runs\<RunId>\.
param(
    [Parameter(Mandatory)][ValidateSet('preflight', 'execute', 'export')][string]$Phase,
    [Parameter(Mandatory)][string]$RunId
)
$ErrorActionPreference = 'Stop'
$Out = "C:\Lab\runs\$RunId"
New-Item -ItemType Directory -Force $Out | Out-Null
# Any error in a phase is written to <phase>.error.txt so the host can show it.
trap {
    "$(Get-Date -Format o)`n$($_ | Out-String)`n$($_.ScriptStackTrace)" |
        Set-Content "$Out\$Phase.error.txt" -Encoding UTF8
    exit 1
}
function Now  { (Get-Date).ToUniversalTime().ToString('o') }
function Save ($name, $obj) { $obj | ConvertTo-Json -Depth 6 | Set-Content "$Out\$name" -Encoding UTF8 }

switch ($Phase) {

  'preflight' {
    # FR-03.4: prerequisites + clean state before launch
    $svc = Get-Service Sysmon64 -ErrorAction SilentlyContinue
    $logReadable = $true
    try { Get-WinEvent -LogName 'Microsoft-Windows-Sysmon/Operational' -MaxEvents 1 | Out-Null } catch { $logReadable = $false }
    $otherRuns = @(Get-ChildItem 'C:\Lab\runs' -Directory -ErrorAction SilentlyContinue | Where-Object Name -ne $RunId)
    $checks = [ordered]@{
        sysmon_running        = [bool]($svc -and $svc.Status -eq 'Running')
        sysmon_log_readable   = $logReadable
        marker_dir_clean      = -not (Test-Path 'C:\Lab\marker\*')
        no_previous_run_dirs  = ($otherRuns.Count -eq 0)
    }
    $id = [Security.Principal.WindowsIdentity]::GetCurrent()
    Save 'preflight.json' ([ordered]@{
        run_id         = $RunId
        checked_at_utc = Now
        guest_user     = $id.Name
        elevated       = ([Security.Principal.WindowsPrincipal]$id).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
        checks         = $checks
        passed         = -not ($checks.Values -contains $false)
        leftover_runs  = @($otherRuns.Name)
    })
  }

  'execute' {
    # FR-03.2/03.3: run the approved command with the run ID and a timeout
    # The host copies the run parameters here (avoids command-line quoting problems)
    $params = Get-Content "C:\Lab\runner\$RunId.params.json" -Raw | ConvertFrom-Json
    $TimeoutSec = [int]$params.timeout_sec
    $cmd = ([string]$params.test_command).Replace('{RUN_ID}', $RunId)
    $env:SIGMAASSURE_RUN_ID = $RunId
    $start = Now
    $p = Start-Process -FilePath "$env:windir\System32\cmd.exe" -ArgumentList "/c $cmd" -PassThru -WindowStyle Hidden
    $null = $p.Handle   # keeps the handle open so ExitCode is available later
    $timedOut = -not $p.WaitForExit($TimeoutSec * 1000)
    if ($timedOut) { try { Stop-Process -Id $p.Id -Force } catch {} }
    $end = Now
    $markers = @(Get-ChildItem 'C:\Lab\marker' -File -ErrorAction SilentlyContinue | ForEach-Object {
        [ordered]@{ name = $_.Name; content = (Get-Content $_.FullName -Raw).Trim() } })
    Save 'execute.json' ([ordered]@{
        run_id           = $RunId
        command          = $cmd
        root_process_id  = $p.Id
        started_utc      = $start
        ended_utc        = $end
        timeout_sec      = $TimeoutSec
        timed_out        = $timedOut
        exit_code        = if ($timedOut) { $null } else { $p.ExitCode }
        marker_files     = $markers   # pipeline self-check only; real effect checks are M05's oracle
    })
  }

  'export' {
    # FR-03.5: export Sysmon log BEFORE rollback
    $evtx = "$Out\sysmon.evtx"
    if (Test-Path $evtx) { Remove-Item $evtx -Force }
    & wevtutil.exe epl 'Microsoft-Windows-Sysmon/Operational' $evtx
    $ok = ($LASTEXITCODE -eq 0) -and (Test-Path $evtx)
    Save 'export.json' ([ordered]@{
        run_id          = $RunId
        exported_at_utc = Now
        channel         = 'Microsoft-Windows-Sysmon/Operational'
        export_ok       = $ok
        evtx_sha256     = if ($ok) { (Get-FileHash $evtx).Hash } else { $null }
        event_count     = if ($ok) { @(Get-WinEvent -Path $evtx -ErrorAction SilentlyContinue).Count } else { 0 }
    })
  }
}
