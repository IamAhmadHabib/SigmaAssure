# Offline checks. No VMware, guest login, or live capture.
$ErrorActionPreference = 'Stop'
foreach ($scriptFile in Get-ChildItem -LiteralPath $PSScriptRoot -Filter '*.ps1' -Recurse) {
    $parseErrors = $null
    [void][System.Management.Automation.Language.Parser]::ParseFile($scriptFile.FullName, [ref]$null, [ref]$parseErrors)
    if ($parseErrors) { throw "$($scriptFile.Name): $parseErrors" }
}
. (Join-Path $PSScriptRoot 'controller-checks.ps1')
$controller = Join-Path $PSScriptRoot 'run-m03.ps1'
$id = 'RUN-20261213-120000-abc123'
foreach ($bad in @(@{TestCommand='not allowed'},@{ManifestId='other'},@{TimeoutSec=0},@{FlushSec=-1},@{Snapshot='other'})) {
    try {
        & $controller -Vmx '' @bad
        throw 'Invalid controller parameter accepted.'
    } catch [System.Management.Automation.ParameterBindingException] { }
}
$pilot = [pscustomobject]@{run_id=$id; manifest_id='placeholder-marker-v0'; timeout_sec=60}
Assert-LabPilot $pilot $id
foreach ($change in @(@{test_command='ignored'},@{run_id='other'},@{manifest_id='other'},@{timeout_sec=0},@{timeout_sec='60'})) {
    $badPilot = $pilot.PSObject.Copy()
    $badPilot | Add-Member -NotePropertyMembers $change -Force
    try {
        Assert-LabPilot $badPilot $id
        throw 'Invalid guest parameters accepted.'
    } catch { if ($_.Exception.Message -notlike 'Only the fixed*') { throw } }
}
$config = Get-Content -LiteralPath (Join-Path $PSScriptRoot 'records\lab-config.json') -Raw | ConvertFrom-Json
if ((Get-FileHash (Join-Path $PSScriptRoot 'records\sysmonconfig.xml')).Hash -ne $config.sysmon_config_sha256) {
    throw 'Sysmon config differs from the lab record.'
}
$checks = @{sysmon_running=$true; sysmon_log_readable=$true; marker_dir_clean=$true; no_previous_run_dirs=$true; config_pinned=$true}
$pre = @{run_id=$id; passed=$true; checks=$checks; config_sha256=$config.sysmon_config_sha256}
if (-not (Test-LabPreflight $pre $id $config.sysmon_config_sha256)) { throw 'Valid preflight failed.' }
if (Test-LabPreflight $pre $id 'wrong') { throw 'Different configuration accepted.' }
foreach ($key in @($checks.Keys)) {
    $checks[$key] = $false
    if (Test-LabPreflight $pre $id $config.sysmon_config_sha256) { throw "False check accepted: $key" }
    $checks[$key] = $true
}
$result = @{run_id=$id; exit_code=0; marker_files=@(@{name='run.txt';content=$id})}
if (-not (Test-LabMarker $result $id)) { throw 'Valid marker failed.' }
$result.marker_files[0].content = 'previous run'
if (Test-LabMarker $result $id) { throw 'Stale marker accepted.' }
$result.marker_files[0].content = $id
$result.exit_code = 1
if (Test-LabMarker $result $id) { throw 'Nonzero exit accepted.' }
foreach ($status in 'COMPLETED','CANCELLED','TIMED_OUT','PREFLIGHT_FAILED') {
    $record = [ordered]@{status=$status; errors=@(); reset_after=$null}
    Set-LabRollback $record 'clean-baseline' $true ''
    if (-not $record.reset_after.ok -or $record.status -ne $status) { throw 'Successful reset changed status.' }
    Set-LabRollback $record 'clean-baseline' $false 'simulated failure'
    if ($record.reset_after.ok -or $record.status -ne 'INFRA_ERROR' -or -not $record.errors.Count) {
        throw 'Failed rollback was not reported.'
    }
}
Write-Output 'PASS: PowerShell syntax, pinned XML, host and guest restrictions, preflight, marker and reset outcomes.'
