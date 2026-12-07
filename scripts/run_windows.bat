@echo off
setlocal
set "SCRIPT_DIR=%~dp0"
set "SKILL_ROOT=%SCRIPT_DIR%.."

if exist "%SKILL_ROOT%\.venv\Scripts\python.exe" (
  set "PY_BIN=%SKILL_ROOT%\.venv\Scripts\python.exe"
) else (
  set "PY_BIN=python"
)

"%PY_BIN%" "%SCRIPT_DIR%create_pmv.py" %*
exit /b %ERRORLEVEL%
