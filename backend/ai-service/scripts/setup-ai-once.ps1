# One-time AI setup: Python check + dependencies + train models
# Run from repo root:  .\backend\ai-service\scripts\setup-ai-once.ps1

$ErrorActionPreference = "Stop"
$AiRoot = Split-Path $PSScriptRoot -Parent
$RepoRoot = Split-Path (Split-Path $AiRoot -Parent) -Parent

function Get-RealPython {
    $candidates = @(
        "$env:LOCALAPPDATA\Programs\Python\Python312\python.exe",
        "$env:LOCALAPPDATA\Programs\Python\Python311\python.exe",
        "$env:ProgramFiles\Python312\python.exe",
        "$env:ProgramFiles\Python311\python.exe"
    )
    foreach ($path in $candidates) {
        if (Test-Path $path) { return $path }
    }
    $cmd = Get-Command python -ErrorAction SilentlyContinue
    if ($cmd -and $cmd.Source -notlike "*WindowsApps*") {
        return $cmd.Source
    }
    return $null
}

Write-Host "=== PowerGrid AI — one-time setup ===" -ForegroundColor Cyan

$python = Get-RealPython
if (-not $python) {
    Write-Host ""
    Write-Host "Python is not installed (Windows Store shortcut does not count)." -ForegroundColor Yellow
    Write-Host "Installing Python 3.12 for current user via winget..." -ForegroundColor Yellow
    Write-Host ""
    winget install Python.Python.3.12 --accept-package-agreements --accept-source-agreements --scope user
    if ($LASTEXITCODE -ne 0) {
        Write-Host "winget install failed. Install manually:" -ForegroundColor Red
        Write-Host "  1. https://www.python.org/downloads/  -> Download Python 3.12" -ForegroundColor White
        Write-Host "  2. Run installer -> CHECK 'Add python.exe to PATH'" -ForegroundColor White
        Write-Host "  3. Close and reopen PowerShell, then run this script again." -ForegroundColor White
        exit 1
    }
    $python = Get-RealPython
    if (-not $python) {
        Write-Host "Python installed. CLOSE this terminal, open a NEW PowerShell, then run:" -ForegroundColor Yellow
        Write-Host "  .\backend\ai-service\scripts\setup-ai-once.ps1" -ForegroundColor White
        exit 0
    }
}

Write-Host "Using Python: $python" -ForegroundColor Green
& $python --version

Set-Location $AiRoot
Write-Host ""
Write-Host "Installing Python packages (one time)..." -ForegroundColor Cyan
& $python -m pip install --upgrade pip
& $python -m pip install -r requirements.txt

Write-Host ""
Write-Host "Training AI models (one time, ~1-3 min)..." -ForegroundColor Cyan
& $python scripts/ensure_models.py
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host ""
Write-Host "=== Done ===" -ForegroundColor Green
Write-Host "Models are in: $AiRoot\data\models"
Write-Host ""
Write-Host "Every day after this, only run the AI service:" -ForegroundColor Cyan
Write-Host "  cd backend\ai-service" -ForegroundColor White
Write-Host "  uvicorn app.main:app --reload --port 8090" -ForegroundColor White
Write-Host ""
Write-Host "Or use full path if 'uvicorn' is not found:" -ForegroundColor Gray
Write-Host "  & `"$python`" -m uvicorn app.main:app --reload --port 8090" -ForegroundColor Gray
