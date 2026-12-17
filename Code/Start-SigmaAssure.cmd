@echo off
setlocal
cd /d "%~dp0" || goto setup
if not exist "backend\.venv\Scripts\python.exe" goto setup
"backend\.venv\Scripts\python.exe" -B -m scripts.start_workspace %*
if errorlevel 1 goto failed
exit /b 0

:setup
echo Follow the setup instructions in the project README to create the Python environment and build the frontend.
:failed
pause
exit /b 1
