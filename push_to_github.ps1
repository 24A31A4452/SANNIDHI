Write-Host "===================================================" -ForegroundColor Cyan
Write-Host "Pushing SANNIDHI Attendance System to GitHub..." -ForegroundColor Cyan
Write-Host "Repository: https://github.com/24A31A4452/SANNIDHI.git" -ForegroundColor Cyan
Write-Host "===================================================" -ForegroundColor Cyan
Write-Host ""

$gitExe = Join-Path $PSScriptRoot ".tools\git\cmd\git.exe"

if (!(Test-Path $gitExe)) {
    Write-Error "Git executable not found at $gitExe"
    exit 1
}

& $gitExe push -u origin main

if ($LASTEXITCODE -eq 0) {
    Write-Host "`n===================================================" -ForegroundColor Green
    Write-Host "[SUCCESS] Successfully pushed to GitHub!" -ForegroundColor Green
    Write-Host "Visit: https://github.com/24A31A4452/SANNIDHI" -ForegroundColor Green
    Write-Host "===================================================" -ForegroundColor Green
} else {
    Write-Host "`n===================================================" -ForegroundColor Yellow
    Write-Host "[NOTE] If authentication is required:" -ForegroundColor Yellow
    Write-Host "1. Username: 24A31A4452"
    Write-Host "2. Password: Your GitHub Personal Access Token (PAT)"
    Write-Host "   Generate one at: https://github.com/settings/tokens (select 'repo' scope)"
    Write-Host "===================================================" -ForegroundColor Yellow
}
