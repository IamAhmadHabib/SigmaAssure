# SigmaAssure M03 - lab account the host controller (vmrun) will log in as.
# Run INSIDE the VM as Administrator. No internet needed.
# It asks you to type the password; it is not stored in this file.

$ErrorActionPreference = 'Stop'
$pw = Read-Host 'Password for new local account labuser' -AsSecureString
New-LocalUser -Name 'labuser' -Password $pw -PasswordNeverExpires -Description 'SigmaAssure lab runner'
Add-LocalGroupMember -Group 'Administrators'     -Member 'labuser'
Add-LocalGroupMember -Group 'Event Log Readers'  -Member 'labuser'   # lets it export the Sysmon log
Write-Host 'labuser created. Log in as labuser once so its profile exists.' -ForegroundColor Green
