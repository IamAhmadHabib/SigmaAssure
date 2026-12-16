# Run on the HOST (laptop with internet). Saves Sysmon.zip and sysmonconfig.xml
# into this folder so 1-guest-setup.ps1 can run inside the VM without internet.
$ErrorActionPreference = 'Stop'
Invoke-WebRequest 'https://download.sysinternals.com/files/Sysmon.zip' -OutFile (Join-Path $PSScriptRoot 'Sysmon.zip') -UseBasicParsing
Copy-Item -LiteralPath (Join-Path $PSScriptRoot '..\records\sysmonconfig.xml') -Destination $PSScriptRoot -Force
Get-ChildItem $PSScriptRoot -Include Sysmon.zip, sysmonconfig.xml -Recurse | Format-Table Name, Length
Write-Host 'Done. Copy the whole M03-lab-setup folder into the VM again.' -ForegroundColor Green
