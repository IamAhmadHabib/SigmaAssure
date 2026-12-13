# SigmaAssure M03 - GUEST setup (run INSIDE the Windows 10 VM, as Administrator,
# while the VM still has internet / Bridged network).
#   Right-click PowerShell > Run as administrator, then:
#   Set-ExecutionPolicy -Scope Process Bypass -Force; .\1-guest-setup.ps1
# Running it means you accept the Sysinternals Sysmon EULA.

$ErrorActionPreference = 'Stop'
$Lab   = 'C:\Lab'
$Tools = "$Lab\tools"
New-Item -ItemType Directory -Force $Tools, "$Lab\runs" | Out-Null

# 1) Get Sysmon + a public Sysmon config.
#    If Sysmon.zip and sysmonconfig.xml sit next to this script (downloaded on the host),
#    use them; otherwise download them (needs internet in the VM).
$files = @{
    'Sysmon.zip'       = 'https://download.sysinternals.com/files/Sysmon.zip'
    'sysmonconfig.xml' = 'https://raw.githubusercontent.com/SwiftOnSecurity/sysmon-config/master/sysmonconfig-export.xml'
}
foreach ($name in $files.Keys) {
    $local = Join-Path $PSScriptRoot $name
    if (Test-Path $local) { Copy-Item $local "$Tools\$name" -Force; "Using local $name" }
    else { Invoke-WebRequest $files[$name] -OutFile "$Tools\$name" -UseBasicParsing; "Downloaded $name" }
}
Expand-Archive "$Tools\Sysmon.zip" "$Tools\Sysmon" -Force

# 2) Install Sysmon with that config, or (if already installed) apply the pinned config
if (Get-Service Sysmon64 -ErrorAction SilentlyContinue) {
    & "$Tools\Sysmon\Sysmon64.exe" -accepteula -c "$Tools\sysmonconfig.xml"
} else {
    & "$Tools\Sysmon\Sysmon64.exe" -accepteula -i "$Tools\sysmonconfig.xml"
}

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
