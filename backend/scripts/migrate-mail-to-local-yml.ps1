$username = [Environment]::GetEnvironmentVariable('MAIL_USERNAME', 'User')
if (-not $username) {
    $username = [Environment]::GetEnvironmentVariable('MAIL_USERNAME', 'Machine')
}
if (-not $username) {
    $username = 'vizibyose@gmail.com'
}

$password = [Environment]::GetEnvironmentVariable('MAIL_PASSWORD', 'User')
if (-not $password) {
    $password = [Environment]::GetEnvironmentVariable('MAIL_PASSWORD', 'Machine')
}
if (-not $password) {
    Write-Error 'MAIL_PASSWORD not found in global environment variables.'
    exit 1
}

$backendRoot = Split-Path -Parent $PSScriptRoot

$authYaml = @"
spring:
  mail:
    username: $username
    password: $password

app:
  auth:
    email-verification:
      enabled: true
      from: $username
      from-name: PowerGrid
"@

$incidentYaml = @"
spring:
  mail:
    username: $username
    password: $password

app:
  notifications:
    email:
      enabled: true
      from: $username
      from-name: PowerGrid
"@

$authPath = Join-Path $backendRoot 'auth-service\src\main\resources\application-local.yml'
$incidentPath = Join-Path $backendRoot 'incident-service\src\main\resources\application-local.yml'

Set-Content -Path $authPath -Value $authYaml -Encoding UTF8
Set-Content -Path $incidentPath -Value $incidentYaml -Encoding UTF8

Write-Host "Created application-local.yml in auth-service and incident-service."
