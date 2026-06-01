# Create or reset a PowerGrid administrator in PostgreSQL (auth DB)
# Usage: .\backend\scripts\create-admin-user.ps1 -Email "you@example.com" -Password "yourpassword" -FullName "Admin Name"

param(
    [Parameter(Mandatory = $false)]
    [string]$Email = "luandavicky5@gmail.com",
    [Parameter(Mandatory = $false)]
    [string]$Password = "12345678",
    [Parameter(Mandatory = $false)]
    [string]$FullName = "PowerGrid Administrator",
    [string]$DbHost = "localhost",
    [int]$DbPort = 5432,
    [string]$DbName = "powergrid_auth",
    [string]$DbUser = "postgres",
    [string]$DbPassword = "12345"
)

$ErrorActionPreference = "Stop"
$psql = "C:\Program Files\PostgreSQL\18\bin\psql.exe"
if (-not (Test-Path $psql)) {
    $psql = (Get-Command psql -ErrorAction SilentlyContinue).Source
}
if (-not $psql) { throw "psql not found. Install PostgreSQL or add bin to PATH." }

$py = "$env:LOCALAPPDATA\Programs\Python\Python312\python.exe"
if (-not (Test-Path $py)) { throw "Python 3.12 not found at $py" }

& $py -m pip install bcrypt -q 2>$null
$hash = & $py -c "import bcrypt; print(bcrypt.hashpw('$Password'.encode(), bcrypt.gensalt(rounds=10)).decode())"
$email = $Email.Trim().ToLower()

$env:PGPASSWORD = $DbPassword
$sql = @"
DELETE FROM users WHERE LOWER(email) = LOWER('$($email.Replace("'", "''"))');
INSERT INTO users (
  id, full_name, email, password_hash, role,
  email_verified, created_at, updated_at
) VALUES (
  gen_random_uuid(),
  '$($FullName.Replace("'", "''"))',
  '$($email.Replace("'", "''"))',
  '$($hash.Replace("'", "''"))',
  'ADMINISTRATOR',
  true,
  NOW() AT TIME ZONE 'UTC',
  NOW() AT TIME ZONE 'UTC'
);
"@

$sql | & $psql -U $DbUser -h $DbHost -p $DbPort -d $DbName -v ON_ERROR_STOP=1
Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue

Write-Host "Administrator ready: $email (role ADMINISTRATOR, email verified)" -ForegroundColor Green
