# Pure checks shared with the offline controller tests.
function Assert-LabPilot ($Parameters, [string]$RunId) {
    if ($RunId -cnotmatch '^RUN-[0-9]{8}-[0-9]{6}-[0-9a-f]{6}\z' -or
        $Parameters.run_id -isnot [string] -or $Parameters.run_id -cne $RunId -or
        $Parameters.manifest_id -isnot [string] -or $Parameters.manifest_id -cne 'placeholder-marker-v0' -or
        @($Parameters.PSObject.Properties.Name | Where-Object { $_ -notin 'run_id','manifest_id','timeout_sec' }).Count -or
        ($Parameters.timeout_sec -isnot [int] -and $Parameters.timeout_sec -isnot [long]) -or
        $Parameters.timeout_sec -lt 1 -or $Parameters.timeout_sec -gt 60) {
        throw 'Only the fixed M03 marker pilot is available.'
    }
}

function Test-LabPreflight ($Report, [string]$RunId, [string]$ConfigHash) {
    if ($Report.run_id -cne $RunId -or $Report.passed -isnot [bool] -or -not $Report.passed) { return $false }
    if (-not $ConfigHash -or $Report.config_sha256 -ne $ConfigHash) { return $false }
    foreach ($key in @('sysmon_running','sysmon_log_readable','marker_dir_clean','no_previous_run_dirs','config_pinned')) {
        if ($Report.checks.$key -isnot [bool] -or -not $Report.checks.$key) { return $false }
    }
    return $true
}

function Test-LabMarker ($Execution, [string]$RunId) {
    $files = @($Execution.marker_files)
    return ($Execution.run_id -ceq $RunId -and ($Execution.exit_code -is [int] -or $Execution.exit_code -is [long]) -and
        $Execution.exit_code -eq 0 -and $files.Count -eq 1 -and
        $files[0].name -ceq 'run.txt' -and $files[0].content -ceq $RunId)
}

function Set-LabRollback ($Record, [string]$Snapshot, [bool]$Restored, [string]$Detail) {
    $Record.reset_after = [ordered]@{
        snapshot = $Snapshot; restored_utc = [DateTime]::UtcNow.ToString('o'); ok = $Restored; detail = $Detail
    }
    if (-not $Restored) {
        $Record.errors += "Rollback failed after $($Record.status). Verify the guest before reuse."
        $Record.status = 'INFRA_ERROR'
    }
}
