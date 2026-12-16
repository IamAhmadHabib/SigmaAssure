@echo off
setlocal
cd /d "%~dp0" || exit /b 1
if not exist "backend\.venv\Scripts\python.exe" goto setup
if not exist "frontend\dist\index.html" goto setup
set "PORT=8000"
if /i "%~1"=="preview" (
    if not exist "..\data\sigmaassure-preview-8766.db" (
        echo The preview library is missing. Run without the preview argument for the default library.
        exit /b 1
    )
    set "SIGMAASSURE_DB=%~dp0..\data\sigmaassure-preview-8766.db"
    set "PORT=8766"
) else if not "%~1"=="" (
    echo Usage: Start-SigmaAssure.cmd [preview]
    exit /b 1
)
echo Open http://127.0.0.1:%PORT%/ after startup. Press Ctrl+C here to stop.
"backend\.venv\Scripts\python.exe" -B -m uvicorn backend.main:app --host 127.0.0.1 --port %PORT%
exit /b %errorlevel%

:setup
echo Follow the setup instructions in the project README to create the Python environment and build the frontend.
exit /b 1
