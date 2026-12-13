# SigmaAssure M03 - host-side run controller (run on the LAPTOP, not in the VM).
#
# One run =  new run ID -> restore clean-baseline -> boot -> preflight checks
#            -> run approved command -> flush wait -> export Sysmon EVTX
#            -> copy artifacts to host + SHA-256 -> restore clean-baseline -> run.json
#
# Usage (PowerShell in this folder):
#   Set-ExecutionPolicy -Scope Process Bypass -Force
#   .\run-m03.ps1                       # placeholder marker test
#   .\run-m03.ps1 -ManifestId <id> -TestCommand "<command from Junaid's manifest>"
# The guest password is asked each time (or read from $env:SIGMAASSURE_GUEST_PW); it is never saved.
# Ctrl+C cancels safely: the VM is still restored and run.json is marked CANCELLED.

param(
    # Override with -Vmx or $env:SIGMAASSURE_VMX if your VM lives elsewhere
    [string]$Vmx         = $(if ($env:SIGMAASSURE_VMX) { $env:SIGMAASSURE_VMX } else {
                             "$env:USERPROFILE\Documents\Virtual Machines\Windows 10 and later x64\Windows 10 and later x64.vmx" }),
    [string]$Snapshot    = 'clean-baseline',
    [string]$GuestUser   = 'labuser',
    [string]$ManifestId  = 'placeholder-marker-v0',
    # {RUN_ID} is replaced with the run ID; the command runs as: cmd.exe /c <TestCommand>
    [string]$TestCommand = 'mkdir C:\Lab\marker & echo {RUN_ID}> C:\Lab\marker\run.txt',
    [int]$TimeoutSec     = 60,
    [int]$FlushSec       = 10,
    [int]$BootTimeoutSec = 300,
    [string]$OutRoot     = 'C:\SigmaAssure\runs'
)
$ErrorActionPreference = 'Stop'

# ---------- setup ----------
$vmrun = @('C:\Program Files\VMware\VMware Workstation\vmrun.exe',
           'C:\Program Files (x86)\VMware\VMware Workstation\vmrun.exe') | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $vmrun)            { throw 'vmrun.exe not found' }
if (-not (Test-Path $Vmx))  { throw "VM not found: $Vmx" }
$GuestRunnerHost  = Join-Path $PSScriptRoot 'guest-runner.ps1'
$GuestRunnerGuest = 'C:\Lab\runner\guest-runner.ps1'
$PS = 'C:\Windows\System32\WindowsPowerShell\v1.0\powershell.exe'

$credFile = 'C:\SigmaAssure\guest-cred.dpapi'   # made by save-guest-password.ps1
$sec = if ($env:SIGMAASSURE_GUEST_PW) { ConvertTo-SecureString $env:SIGMAASSURE_GUEST_PW -AsPlainText -Force }
       elseif (Test-Path $credFile) { Get-Content $credFile | ConvertTo-SecureString }
       else { Read-Host "Password for guest account $GuestUser" -AsSecureString }
$script:pw = [Runtime.InteropServices.Marshal]::PtrToStringBSTR([Runtime.InteropServices.Marshal]::SecureStringToBSTR($sec))

$RunId   = 'RUN-{0}-{1}' -f (Get-Date -Format 'yyyyMMdd-HHmmss'), [guid]::NewGuid().ToString('N').Substring(0, 6)
$HostDir = Join-Path $OutRoot $RunId
New-Item -ItemType Directory -Force $HostDir | Out-Null
$GuestDir = "C:\Lab\runs\$RunId"

function Now { (Get-Date).ToUniversalTime().ToString('o') }
function Log ($msg) { Write-Host ("[{0}] {1}" -f (Get-Date -Format 'HH:mm:ss'), $msg) }

function Invoke-Vmrun ([string[]]$VmArgs, [switch]$Guest, [switch]$AllowFail) {
    $a = @('-T', 'ws')
    if ($Guest) { $a += @('-gu', $GuestUser, '-gp', $script:pw) }
    $out = (& $vmrun @($a + $VmArgs) 2>&1 | Out-String).Trim()
    $code = $LASTEXITCODE
    if ($code -ne 0 -and -not $AllowFail) { throw "vmrun $($VmArgs[0]) failed (exit $code): $out" }
    [pscustomobject]@{ Code = $code; Out = $out }
}
function Invoke-GuestPhase ([string]$Phase, [string]$Extra = '') {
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
    $script:lastPhaseOut = "vmrun exit $($r.Code): $($r.Out)"
    if ($r.Code -ne 0) {
        Log "  vmrun said: $($r.Out)"
        $dst = Join-Path $HostDir "$Phase.console.log"
        Invoke-Vmrun @('copyFileFromGuestToHost', $Vmx, $consoleLog, $dst) -Guest -AllowFail | Out-Null
        if (Test-Path $dst) { Log "  guest console output:"; Get-Content $dst | ForEach-Object { Log "    $_" } }
        else { Log '  (could not fetch guest console log either)' }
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
        $guestErr = if (Test-Path $errDst) { (Get-Content $errDst -Raw).Trim() } else { '(no guest error file)' }
        throw "Could not copy $Name from guest: $($r.Out)`n  runProgramInGuest -> $($script:lastPhaseOut)`n  guest error -> $guestErr"
    }
    $dst
}

# ---------- run record ----------
$rec = [ordered]@{
    run_id            = $RunId
    status            = 'STARTED'
    manifest_id       = $ManifestId
    test_command      = $TestCommand
    host_started_utc  = Now
    environment       = [ordered]@{
        hypervisor    = 'VMware Workstation ' + (Get-Item $vmrun).VersionInfo.ProductVersion
        vmx           = $Vmx
        snapshot      = $Snapshot
        guest_user    = $GuestUser
        guest_runner_sha256 = (Get-FileHash $GuestRunnerHost).Hash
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
$lock = Join-Path $OutRoot '.run.lock'
try { $lockStream = [IO.File]::Open($lock, 'OpenOrCreate', 'ReadWrite', 'None') }
catch { throw 'Another run is in progress (lock file busy). Runs must be sequential.' }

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
        if ($r.Out -match 'exists' -and $r.Out -notmatch 'not exist') { $ready = $true; break }
        Start-Sleep 5
    }
    if (-not $ready) { throw "Guest not ready after $BootTimeoutSec s (last vmrun reply: $($r.Out))" }
    $rec.reset_before = [ordered]@{ snapshot = $Snapshot; restored_and_booted_utc = Now; ok = $true }

    # 2. Copy the runner into the guest
    Invoke-Vmrun @('createDirectoryInGuest', $Vmx, 'C:\Lab\runner') -Guest -AllowFail | Out-Null
    Invoke-Vmrun @('copyFileFromHostToGuest', $Vmx, $GuestRunnerHost, $GuestRunnerGuest) -Guest | Out-Null

    # 3. Preflight checks (FR-03.4)
    Log 'Preflight checks...'
    Invoke-GuestPhase 'preflight'
    $rec.preflight = Get-Content (Get-GuestFile 'preflight.json') -Raw | ConvertFrom-Json
    if (-not $rec.preflight.passed) {
        $rec.status = 'PREFLIGHT_FAILED'
        throw "Preflight failed: $($rec.preflight.checks | ConvertTo-Json -Compress)"
    }

    # 4. Execute the approved command (FR-03.2, FR-03.3)
    Log "Executing: $TestCommand"
    $paramsFile = Join-Path $HostDir 'params.json'
    [ordered]@{ run_id = $RunId; manifest_id = $ManifestId; test_command = $TestCommand; timeout_sec = $TimeoutSec } |
        ConvertTo-Json | Set-Content $paramsFile -Encoding UTF8
    Invoke-Vmrun @('copyFileFromHostToGuest', $Vmx, $paramsFile, "C:\Lab\runner\$RunId.params.json") -Guest | Out-Null
    Invoke-GuestPhase 'execute'
    $rec.execution = Get-Content (Get-GuestFile 'execute.json') -Raw | ConvertFrom-Json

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
    $rec.export = Get-Content (Get-GuestFile 'export.json') -Raw | ConvertFrom-Json
    if (-not $rec.export.export_ok) { throw 'EVTX export failed inside the guest' }
    $evtx = Get-GuestFile 'sysmon.evtx'

    # 6. Hash everything on the host
    foreach ($f in Get-ChildItem $HostDir -File) {
        $rec.artifacts += [ordered]@{ file = $f.Name; bytes = $f.Length; sha256 = (Get-FileHash $f.FullName).Hash }
    }
    $hostHash = (Get-FileHash $evtx).Hash
    if ($hostHash -ne $rec.export.evtx_sha256) { throw "EVTX hash mismatch guest=$($rec.export.evtx_sha256) host=$hostHash" }

    $rec.status = if ($rec.execution.timed_out) { 'TIMED_OUT' } else { 'COMPLETED' }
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
    $r = Invoke-Vmrun @('revertToSnapshot', $Vmx, $Snapshot) -AllowFail
    $rec.reset_after = [ordered]@{ snapshot = $Snapshot; restored_utc = Now; ok = ($r.Code -eq 0); detail = $r.Out }
    $rec.host_finished_utc = Now
    $rec | ConvertTo-Json -Depth 8 | Set-Content (Join-Path $HostDir 'run.json') -Encoding UTF8
    $lockStream.Close(); Remove-Item $lock -ErrorAction SilentlyContinue
    $script:pw = $null
    Log "Status: $($rec.status)"
    Log "Evidence: $HostDir"
}
