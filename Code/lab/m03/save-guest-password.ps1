# Saves the labuser password ENCRYPTED (Windows DPAPI) so run-m03.ps1 can run without asking.
# Only your Windows account on this laptop can decrypt it. Run once:
#   .\save-guest-password.ps1
$ErrorActionPreference = 'Stop'
$file = 'C:\SigmaAssure\guest-cred.dpapi'
New-Item -ItemType Directory -Force (Split-Path $file) | Out-Null
Read-Host 'labuser password' -AsSecureString | ConvertFrom-SecureString | Set-Content $file
Write-Host "Saved (encrypted) to $file" -ForegroundColor Green
