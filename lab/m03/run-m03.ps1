# SigmaAssure M03 - host-side run controller (run on the LAPTOP, not in the VM).
#
# One run =  new run ID -> restore clean-baseline -> boot -> preflight checks
#            -> run approved command -> flush wait -> export Sysmon EVTX
#            -> copy artifacts to host + SHA-256 -> restore clean-baseline -> run.json
#
# Usage (PowerShell in this folder):
#   .\run-m03.ps1 -Vmx <path to the dedicated lab VM>
# This pilot only writes its own run ID. M05 procedure approval remains separate.
[CmdletBinding(PositionalBinding=$false)]
param(
    [string]$Vmx         = $env:SIGMAASSURE_VMX,
    [ValidateSet('clean-baseline', IgnoreCase=$false)][string]$Snapshot = 'clean-baseline',
    [string]$GuestUser   = 'labuser',
    [ValidateSet('placeholder-marker-v0', IgnoreCase=$false)][string]$ManifestId = 'placeholder-marker-v0',
    [ValidateRange(1,60)][int]$TimeoutSec = 60,
    [ValidateRange(1,60)][int]$FlushSec = 10,
    [ValidateRange(1,600)][int]$BootTimeoutSec = 300,
    [string]$OutRoot     = 'C:\SigmaAssure\runs'
)
$ErrorActionPreference = 'Stop'
$ChecksHost = Join-Path $PSScriptRoot 'controller-checks.ps1'
. $ChecksHost
$config = Get-Content -LiteralPath (Join-Path $PSScriptRoot 'records\lab-config.json') -Raw | ConvertFrom-Json
if ((Get-FileHash -LiteralPath (Join-Path $PSScriptRoot 'records\sysmonconfig.xml')).Hash -ne $config.sysmon_config_sha256) {
    throw 'The pinned Sysmon configuration differs from the lab record.'
}

# ---------- setup ----------
$vmrun = @('C:\Program Files\VMware\VMware Workstation\vmrun.exe',
           'C:\Program Files (x86)\VMware\VMware Workstation\vmrun.exe') | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $vmrun)            { throw 'vmrun.exe not found' }
if (-not $Vmx -or [IO.Path]::GetExtension($Vmx) -ne '.vmx' -or
    -not (Test-Path -LiteralPath $Vmx -PathType Leaf)) {
    throw 'Set SIGMAASSURE_VMX or pass -Vmx for the dedicated, isolated lab VM.'
}
$Vmx = (Get-Item -LiteralPath $Vmx).FullName
$GuestRunnerHost  = Join-Path $PSScriptRoot 'guest-runner.ps1'
$GuestRunnerGuest = 'C:\Lab\runner\guest-runner.ps1'
$PS = 'C:\Windows\System32\WindowsPowerShell\v1.0\powershell.exe'

$credFile = 'C:\SigmaAssure\guest-cred.dpapi'   # made by save-guest-password.ps1
$sec = if ($env:SIGMAASSURE_GUEST_PW) { ConvertTo-SecureString $env:SIGMAASSURE_GUEST_PW -AsPlainText -Force }
       elseif (Test-Path $credFile) { Get-Content $credFile | ConvertTo-SecureString }
       else { Read-Host "Password for guest account $GuestUser" -AsSecureString }

$RunId   = 'RUN-{0}-{1}' -f (Get-Date -Format 'yyyyMMdd-HHmmss'), [guid]::NewGuid().ToString('N').Substring(0, 6)
$HostDir = Join-Path $OutRoot $RunId
$GuestDir = "C:\Lab\runs\$RunId"

function Now { (Get-Date).ToUniversalTime().ToString('o') }
function Log ($msg) { Write-Host ("[{0}] {1}" -f (Get-Date -Format 'HH:mm:ss'), $msg) }

function Invoke-Vmrun ([string[]]$VmArgs, [switch]$Guest, [switch]$AllowFail) {
    $a = @('-T', 'ws')
    if ($Guest) { $a += @('-gu', $GuestUser, '-gp', $credential.GetNetworkCredential().Password) }
    $out = (& $vmrun @($a + $VmArgs) 2>&1 | Out-String).Trim()
    $code = $LASTEXITCODE
    if ($code -ne 0 -and -not $AllowFail) { throw "vmrun $($VmArgs[0]) failed (exit $code)." }
    [pscustomobject]@{ Code = $code; Out = $out }
}
function Invoke-GuestPhase ([string]$Phase) {
    # The full command goes into a small .cmd file that is copied into the guest, so no
    # argument passed through vmrun contains spaces or quotes (avoids quoting bugs).
    # PowerShell's console output (incl. load errors) goes to C:\Users\Public.
    $consoleLog = "C:\Users\Public\sigmaassure-$RunId-$Phase.log"
    $cmdName  = "$RunId-$Phase.cmd"
    $cmdHost  = Join-Path $HostDir $cmdName
    $cmdGuest = "C:\Lab\runner\$cmdName"
    @(
        "@$PS -NoProfile -ExecutionPolicy Bypass -File $GuestRunnerGuest -Phase $Phase -RunId $RunId > $consoleLog 2>&1",
        '@exit /b %ERRORLEVEL%'
    ) | Set-Content $cmdHost -Encoding ASCII
    Invoke-Vmrun @('copyFileFromHostToGuest', $Vmx, $cmdHost, $cmdGuest) -Guest | Out-Null
    $r = Invoke-Vmrun @('runProgramInGuest', $Vmx, 'C:\Windows\System32\cmd.exe', '/c', $cmdGuest) -Guest -AllowFail
    $script:lastPhase = $Phase
    if ($r.Code -ne 0) {
        $dst = Join-Path $HostDir "$Phase.console.log"
        Invoke-Vmrun @('copyFileFromGuestToHost', $Vmx, $consoleLog, $dst) -Guest -AllowFail | Out-Null
        throw "Guest $Phase phase failed (exit $($r.Code)). Check the local console log."
    }
}
function Get-GuestFile ([string]$Name) {
    $dst = Join-Path $HostDir $Name
    $r = Invoke-Vmrun @('copyFileFromGuestToHost', $Vmx, "$GuestDir\$Name", $dst) -Guest -AllowFail
    if ($r.Code -ne 0 -or -not (Test-Path $dst)) {
        # Try to fetch the guest-side error file for this phase
        $errName = "$($script:lastPhase).error.txt"
        $errDst  = Join-Path $HostDir $errName
        Invoke-Vmrun @('copyFileFromGuestToHost', $Vmx, "$GuestDir\$errName", $errDst) -Guest -AllowFail | Out-Null
        throw "Could not copy $Name from guest (exit $($r.Code)). Inspect the local phase diagnostics."
    }
    $dst
}

# ---------- run record ----------
$rec = [ordered]@{
    run_id            = $RunId
    status            = 'STARTED'
    manifest_id       = $ManifestId
    contract          = 'sigmaassure-m03-marker-v1'
    host_started_utc  = Now
    environment       = [ordered]@{
        hypervisor    = 'VMware Workstation ' + (Get-Item $vmrun).VersionInfo.ProductVersion
        vmx           = $Vmx
        snapshot      = $Snapshot
        guest_user    = $GuestUser
        guest_runner_sha256 = (Get-FileHash $GuestRunnerHost).Hash
        checks_sha256 = (Get-FileHash $ChecksHost).Hash
    }
    reset_before      = $null
    preflight         = $null
    execution         = $null
    time_window_utc   = $null
    export            = $null
    artifacts         = @()
    reset_after       = $null
    errors            = @()
}

# FR-03.3 sequential execution: only one run at a time
$credential = [PSCredential]::new($GuestUser, $sec)
# Key the lock to the VM, even when two hosts choose different output folders.
$lock = "$Vmx.sigmaassure.lock"
try { $lockStream = [IO.File]::Open($lock, 'OpenOrCreate', 'ReadWrite', 'None') }
catch { throw 'Cannot lock the lab VM. Check permissions and wait for any active run to finish.' }

try {
    New-Item -ItemType Directory -Force $OutRoot | Out-Null
    New-Item -ItemType Directory $HostDir | Out-Null
    try {
        Log "Run $RunId  (manifest: $ManifestId)"

        # 1. Restore clean snapshot and boot (FR-03.1, BR-07)
        Log "Restoring snapshot '$Snapshot'..."
        Invoke-Vmrun @('revertToSnapshot', $Vmx, $Snapshot) | Out-Null
        Invoke-Vmrun @('start', $Vmx, 'nogui') | Out-Null
        Log 'Waiting for the guest to boot and accept commands...'
        $deadline = (Get-Date).AddSeconds($BootTimeoutSec); $ready = $false
        while ((Get-Date) -lt $deadline) {
            $r = Invoke-Vmrun @('directoryExistsInGuest', $Vmx, 'C:\Lab') -Guest -AllowFail
            if ($r.Code -eq 0 -and $r.Out -match 'exists' -and $r.Out -notmatch 'not exist') { $ready = $true; break }
            Start-Sleep 5
        }
        if (-not $ready) { throw "Guest not ready after $BootTimeoutSec s." }
        $rec.reset_before = [ordered]@{ snapshot = $Snapshot; restored_and_booted_utc = Now; ok = $true }

        # 2. Copy the runner into the guest
        Invoke-Vmrun @('createDirectoryInGuest', $Vmx, 'C:\Lab\runner') -Guest -AllowFail | Out-Null
        Invoke-Vmrun @('copyFileFromHostToGuest', $Vmx, $GuestRunnerHost, $GuestRunnerGuest) -Guest | Out-Null
        Invoke-Vmrun @('copyFileFromHostToGuest', $Vmx, $ChecksHost, 'C:\Lab\runner\controller-checks.ps1') -Guest | Out-Null

        # 3. Preflight checks (FR-03.4)
        Log 'Preflight checks...'
        Invoke-GuestPhase 'preflight'
        $rec.preflight = Get-Content -LiteralPath (Get-GuestFile 'preflight.json') -Raw | ConvertFrom-Json
        if (-not (Test-LabPreflight $rec.preflight $RunId $config.sysmon_config_sha256)) {
            $rec.status = 'PREFLIGHT_FAILED'
            throw "Preflight failed: $($rec.preflight.checks | ConvertTo-Json -Compress)"
        }

        # 4. Execute the approved command (FR-03.2, FR-03.3)
        Log "Running the fixed marker check"
        $paramsFile = Join-Path $HostDir 'params.json'
        [ordered]@{ run_id = $RunId; manifest_id = $ManifestId; timeout_sec = $TimeoutSec } |
            ConvertTo-Json | Set-Content $paramsFile -Encoding UTF8
        Invoke-Vmrun @('copyFileFromHostToGuest', $Vmx, $paramsFile, "C:\Lab\runner\$RunId.params.json") -Guest | Out-Null
        Invoke-GuestPhase 'execute'
        $rec.execution = Get-Content -LiteralPath (Get-GuestFile 'execute.json') -Raw | ConvertFrom-Json
        if ($rec.execution.run_id -cne $RunId -or $rec.execution.timed_out -isnot [bool] -or
            $rec.execution.root_process_id -le 0 -or -not $rec.execution.started_utc -or -not $rec.execution.ended_utc) {
            throw 'Missing or inconsistent execution record.'
        }

        # 5. Flush wait, then export Sysmon BEFORE rollback (FR-03.5)
        Log "Waiting $FlushSec s for Sysmon to flush..."
        Start-Sleep $FlushSec
        $rec.time_window_utc = [ordered]@{
            start = $rec.execution.started_utc
            end   = $rec.execution.ended_utc
            flush_sec = $FlushSec
            clock = 'guest UTC (matches Sysmon UtcTime)'
        }
        Log 'Exporting Sysmon EVTX...'
        Invoke-GuestPhase 'export'
        $rec.export = Get-Content -LiteralPath (Get-GuestFile 'export.json') -Raw | ConvertFrom-Json
        if ($rec.export.run_id -cne $RunId -or $rec.export.export_ok -isnot [bool] -or -not $rec.export.export_ok) {
            throw 'EVTX export failed or belongs to another run.'
        }
        $evtx = Get-GuestFile 'sysmon.evtx'

        # 6. Hash everything on the host
        foreach ($f in Get-ChildItem $HostDir -File) {
            $rec.artifacts += [ordered]@{ file = $f.Name; bytes = $f.Length; sha256 = (Get-FileHash -LiteralPath $f.FullName).Hash }
        }
        $hostHash = (Get-FileHash -LiteralPath $evtx).Hash
        if ($hostHash -ne $rec.export.evtx_sha256) { throw "EVTX hash mismatch guest=$($rec.export.evtx_sha256) host=$hostHash" }

        if ($rec.export.event_count -le 0) { throw 'No readable Sysmon events in export.' }
        if ($rec.execution.timed_out) { $rec.status = 'TIMED_OUT' }
        elseif (Test-LabMarker $rec.execution $RunId) { $rec.status = 'COMPLETED' }
        else { throw 'Marker self-check failed. Review the guest execution record.' }
    }
    catch {
        if ($rec.status -eq 'STARTED') { $rec.status = 'INFRA_ERROR' }
        $rec.errors += "$($_.Exception.Message)"
        Log "ERROR: $($_.Exception.Message)"
    }
    finally {
        if ($rec.status -eq 'STARTED') { $rec.status = 'CANCELLED' }   # Ctrl+C lands here
        # 7. Roll back so the next run starts clean (FR-03.5)
        Log "Restoring snapshot '$Snapshot' (rollback)..."
        try {
            $r = Invoke-Vmrun @('revertToSnapshot', $Vmx, $Snapshot) -AllowFail
            $restored = ($r.Code -eq 0)
            $detail = $r.Out
        } catch {
            $restored = $false
            $detail = 'VMware could not finish the reset.'
        }
        Set-LabRollback $rec $Snapshot $restored $detail
        $rec.host_finished_utc = Now
        $rec | ConvertTo-Json -Depth 8 | Set-Content (Join-Path $HostDir 'run.json') -Encoding UTF8
        Log "Status: $($rec.status)"
        Log "Evidence: $HostDir"
    }
} finally {
    $lockStream.Dispose()
    $credential = $null
    $sec.Dispose()
}
if ($rec.status -ne 'COMPLETED') { throw "M03 ended with $($rec.status). Inspect the run record." }
