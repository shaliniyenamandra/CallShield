@echo off
cd /d "%~dp0"
set "PYTHONUTF8=1"
set "HF_HOME=%~dp0runtime\hf"
set "HF_HUB_DISABLE_XET=1"
set "CS_QWEN=0"
if exist "runtime\platform-tools\adb.exe" "runtime\platform-tools\adb.exe" reverse tcp:8765 tcp:8765
if exist "..\CallShield\runtime\platform-tools\adb.exe" "..\CallShield\runtime\platform-tools\adb.exe" reverse tcp:8765 tcp:8765
set "CS_PY=python"
if exist ".venv\Scripts\python.exe" set "CS_PY=.venv\Scripts\python.exe"
if /i "%~1"=="ai" set "CS_QWEN=1"
"%CS_PY%" -u server.py
pause
