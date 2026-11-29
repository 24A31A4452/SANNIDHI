@echo off
echo ===================================================
echo Pushing SANNIDHI Attendance System to GitHub...
echo Repository: https://github.com/24A31A4452/SANNIDHI.git
echo ===================================================
echo.

set GIT_EXE=%~dp0.tools\git\cmd\git.exe

if not exist "%GIT_EXE%" (
    echo Git executable not found at %GIT_EXE%
    pause
    exit /b 1
)

"%GIT_EXE%" push -u origin main

if %ERRORLEVEL% EQU 0 (
    echo.
    echo ===================================================
    echo [SUCCESS] Successfully pushed to GitHub!
    echo Visit: https://github.com/24A31A4452/SANNIDHI
    echo ===================================================
) else (
    echo.
    echo ===================================================
    echo [NOTICE] If prompted for authentication:
    echo 1. Enter your GitHub username: 24A31A4452
    echo 2. For password, use your GitHub Personal Access Token (PAT).
    echo Create token at: https://github.com/settings/tokens
    echo ===================================================
)

pause
