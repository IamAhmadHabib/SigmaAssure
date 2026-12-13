# SigmaAssure M03 - GUEST setup (run INSIDE the Windows 10 VM, as Administrator,
# using the offline setup folder prepared by the host).
#   Right-click PowerShell > Run as administrator, then:
#   Set-ExecutionPolicy -Scope Process Bypass -Force; .\1-guest-setup.ps1
# Running it means you accept the Sysinternals Sysmon EULA.

$ErrorActionPreference = 'Stop'
$Lab   = 'C:\Lab'
$Tools = "$Lab\tools"
New-Item -ItemType Directory -Force $Tools, "$Lab\runs" | Out-Null

# 1) Only install the recorded build and configuration. A newer download needs review.
foreach ($name in 'Sysmon.zip','sysmonconfig.xml') {
    Copy-Item -LiteralPath (Join-Path $PSScriptRoot $name) -Destination "$Tools\$name" -Force
}
Expand-Archive "$Tools\Sysmon.zip" "$Tools\Sysmon" -Force
$pinnedExe = '1A5186D20F3AC172036AE67838DFD2368767EE2FF2BC551E9DFBB8EAFDAAB551'
if ((Get-FileHash "$Tools\Sysmon\Sysmon64.exe").Hash -ne $pinnedExe -or
    (Get-FileHash "$Tools\sysmonconfig.xml").Hash -ne '055FEBC600E6D7448CDF3812307275912927A62B1F94D0D933B64B294BC87162') {
    throw 'Sysmon or XML differs from the recorded baseline. Check records/lab-config.json before setup.'
}

# 2) Install Sysmon with that config, or (if already installed) apply the pinned config
if (Get-Service Sysmon64 -ErrorAction SilentlyContinue) {
    if ((Get-FileHash "$env:windir\Sysmon64.exe").Hash -ne $pinnedExe) { throw 'Installed Sysmon version differs from the lab baseline.' }
    & "$Tools\Sysmon\Sysmon64.exe" -accepteula -c "$Tools\sysmonconfig.xml"
} else {
    & "$Tools\Sysmon\Sysmon64.exe" -accepteula -i "$Tools\sysmonconfig.xml"
}

if ($LASTEXITCODE -ne 0) { throw 'Sysmon installation or configuration failed.' }
# 3) Check Sysmon is running and logging
Get-Service Sysmon64 | Format-Table Name, Status
Get-WinEvent -LogName 'Microsoft-Windows-Sysmon/Operational' -MaxEvents 3 | Format-Table TimeCreated, Id

# 4) Record the lab configuration (put this file in your M03 docs)
$cv = Get-ItemProperty 'HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion'
$info = [ordered]@{
    recorded_at        = (Get-Date).ToString('o')
    guest_os           = $cv.ProductName
    guest_version      = $cv.DisplayVersion
    guest_build        = "$($cv.CurrentBuild).$($cv.UBR)"
    sysmon_version     = (Get-Item "$Tools\Sysmon\Sysmon64.exe").VersionInfo.FileVersion
    sysmon_exe_sha256  = (Get-FileHash "$Tools\Sysmon\Sysmon64.exe").Hash
    sysmon_installed_version = (Get-Item "$env:windir\Sysmon64.exe" -ErrorAction SilentlyContinue).VersionInfo.FileVersion
    sysmon_config      = 'SwiftOnSecurity sysmonconfig-export.xml'
    sysmon_config_sha256 = (Get-FileHash "$Tools\sysmonconfig.xml").Hash
    vmware_tools       = (Get-Service VMTools -ErrorAction SilentlyContinue).Status
}
$info | ConvertTo-Json | Set-Content "$Lab\lab-config.json" -Encoding UTF8
$info | Format-List
Write-Host "`nSaved $Lab\lab-config.json. Copy it to the host for the M03 docs." -ForegroundColor Green
