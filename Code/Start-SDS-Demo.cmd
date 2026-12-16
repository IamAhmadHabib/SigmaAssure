@echo off
setlocal
cd /d "%~dp0" || exit /b 1
if not exist "backend\.venv\Scripts\python.exe" (
    echo Complete the setup in the project README first.
    exit /b 1
)
"backend\.venv\Scripts\python.exe" -B -m scripts.sds_demo %*
exit /b %errorlevel%
