# Run on the HOST (laptop with internet). Saves Sysmon.zip and sysmonconfig.xml
# into this folder so 1-guest-setup.ps1 can run inside the VM without internet.
$ErrorActionPreference = 'Stop'
Invoke-WebRequest 'https://download.sysinternals.com/files/Sysmon.zip' -OutFile (Join-Path $PSScriptRoot 'Sysmon.zip') -UseBasicParsing
Invoke-WebRequest 'https://raw.githubusercontent.com/SwiftOnSecurity/sysmon-config/master/sysmonconfig-export.xml' `
    -OutFile (Join-Path $PSScriptRoot 'sysmonconfig.xml') -UseBasicParsing
Get-ChildItem $PSScriptRoot -Include Sysmon.zip, sysmonconfig.xml -Recurse | Format-Table Name, Length
Write-Host 'Done. Copy the whole M03-lab-setup folder into the VM again.' -ForegroundColor Green
