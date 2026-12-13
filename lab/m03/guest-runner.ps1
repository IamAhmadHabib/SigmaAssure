# SigmaAssure M03 - guest-side runner.
# Copied into the VM by run-m03.ps1 for every run and called through vmrun.
# You never run this yourself. Each phase writes a JSON file to C:\Lab\runs\<RunId>\.
param(
    [Parameter(Mandatory)][ValidateSet('preflight', 'execute', 'export')][string]$Phase,
    [Parameter(Mandatory)][ValidatePattern('^RUN-[0-9]{8}-[0-9]{6}-[A-Fa-f0-9]{6}\z')][string]$RunId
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
    $otherRuns = @(Get-ChildItem 'C:\Lab\runs' -Force -Directory | Where-Object Name -ne $RunId)
    $config = 'C:\Lab\tools\sysmonconfig.xml'
    $configHash = if (Test-Path -LiteralPath $config -PathType Leaf) { (Get-FileHash -LiteralPath $config).Hash }
    $checks = [ordered]@{
        sysmon_running        = [bool]($svc -and $svc.Status -eq 'Running')
        sysmon_log_readable   = $logReadable
        marker_dir_clean      = -not (Test-Path -LiteralPath 'C:\Lab\marker') -or
            @(Get-ChildItem -LiteralPath 'C:\Lab\marker' -Force).Count -eq 0
        no_previous_run_dirs  = ($otherRuns.Count -eq 0)
        config_pinned         = $configHash -eq '055FEBC600E6D7448CDF3812307275912927A62B1F94D0D933B64B294BC87162'
    }
    $id = [Security.Principal.WindowsIdentity]::GetCurrent()
    Save 'preflight.json' ([ordered]@{
        run_id         = $RunId
        checked_at_utc = Now
        guest_user     = $id.Name
        elevated       = ([Security.Principal.WindowsPrincipal]$id).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
        checks         = $checks
        config_sha256  = $configHash
        passed         = -not ($checks.Values -contains $false)
        leftover_runs  = @($otherRuns.Name)
    })
  }

  'execute' {
    # FR-03.2/03.3: run the approved command with the run ID and a timeout
    # The host copies the run parameters here (avoids command-line quoting problems)
    $params = Get-Content "C:\Lab\runner\$RunId.params.json" -Raw | ConvertFrom-Json
    # Never interpret command text from a caller, a rule, or an imported record.
    . (Join-Path $PSScriptRoot 'controller-checks.ps1')
    Assert-LabPilot $params $RunId
    $TimeoutSec = [int]$params.timeout_sec
    New-Item -ItemType Directory -Force 'C:\Lab\marker' | Out-Null
    $cmd = ">C:\Lab\marker\run.txt echo $RunId"
    $env:SIGMAASSURE_RUN_ID = $RunId
    $start = Now
    $p = Start-Process -FilePath "$env:windir\System32\cmd.exe" -ArgumentList "/d /c $cmd" -PassThru -WindowStyle Hidden
    $null = $p.Handle   # keeps the handle open so ExitCode is available later
    $timedOut = -not $p.WaitForExit($TimeoutSec * 1000)
    if ($timedOut -and -not $p.HasExited) { $p.Kill(); $p.WaitForExit() }
    $end = Now
    $markers = @(if (Test-Path -LiteralPath 'C:\Lab\marker\run.txt' -PathType Leaf) {
        [ordered]@{ name = 'run.txt'; content = ([string](Get-Content -LiteralPath 'C:\Lab\marker\run.txt' -Raw)).Trim() }
    })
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
