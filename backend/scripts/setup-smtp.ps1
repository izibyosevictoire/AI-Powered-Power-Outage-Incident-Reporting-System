# Creates application-local.yml for auth-service and incident-service (gitignored).
# Use a Google App Password: https://myaccount.google.com/apppasswords

$ErrorActionPreference = "Stop"
$backendRoot = Split-Path -Parent $PSScriptRoot

$defaultEmail = "vizibyose@gmail.com"
$email = Read-Host "Gmail address to send from [$defaultEmail]"
if ([string]::IsNullOrWhiteSpace($email)) { $email = $defaultEmail }

Write-Host ""
Write-Host "Enter your Google App Password (16 characters, no spaces)."
Write-Host "Create one at: https://myaccount.google.com/apppasswords"
Write-Host "Use an App Password — NOT your normal Gmail login password."
Write-Host ""
$secure = Read-Host "App password" -AsSecureString
$ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
try {
    $password = [Runtime.InteropServices.Marshal]::PtrToStringAuto($ptr)
} finally {
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr)
}
if ([string]::IsNullOrWhiteSpace($password)) {
    Write-Error "App password cannot be empty."
    exit 1
}

$authYaml = @"
spring:
  mail:
    username: $email
    password: $password

app:
  auth:
    email:
      dev-log-only: false
    email-verification:
      enabled: true
      from: $email
      from-name: PowerGrid
"@

$incidentYaml = @"
spring:
  mail:
    username: $email
    password: $password

app:
  notifications:
    email:
      enabled: true
      from: $email
      from-name: PowerGrid
"@

$authPath = Join-Path $backendRoot "auth-service\src\main\resources\application-local.yml"
$incidentPath = Join-Path $backendRoot "incident-service\src\main\resources\application-local.yml"

Set-Content -Path $authPath -Value $authYaml -Encoding UTF8
Set-Content -Path $incidentPath -Value $incidentYaml -Encoding UTF8

Write-Host ""
Write-Host "Saved SMTP settings to:"
Write-Host "  $authPath"
Write-Host "  $incidentPath"
Write-Host ""
Write-Host "Restart auth-service (and incident-service if running), then send an invite again."
