# Loads backend/.env into the current PowerShell session.
# Usage (from backend/):
#   . .\load-env.ps1
#   cd auth-service; mvn spring-boot:run

$envFile = Join-Path $PSScriptRoot ".env"
if (-not (Test-Path $envFile)) {
    Write-Error "Missing $envFile — copy .env.example to .env and set MAIL_PASSWORD."
    return
}

Get-Content $envFile | ForEach-Object {
    $line = $_.Trim()
    if ($line -eq "" -or $line.StartsWith("#")) {
        return
    }
    $eq = $line.IndexOf("=")
    if ($eq -lt 1) {
        return
    }
    $name = $line.Substring(0, $eq).Trim()
    $value = $line.Substring($eq + 1).Trim()
    if ($value.StartsWith('"') -and $value.EndsWith('"')) {
        $value = $value.Substring(1, $value.Length - 2)
    }
    Set-Item -Path "Env:$name" -Value $value
}

Write-Host "Loaded environment from .env"

if (-not $env:MAIL_PASSWORD) {
    Write-Warning "MAIL_PASSWORD is empty — email will not work until you add your Google App Password to .env"
}
