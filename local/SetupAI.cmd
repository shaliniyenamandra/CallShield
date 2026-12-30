@echo off
cd /d "%~dp0"
if not exist runtime mkdir runtime
set "TEMP=%~dp0runtime"
set "TMP=%TEMP%"
set "PIP_CACHE_DIR=%TEMP%\pip"
set "HF_HOME=%TEMP%\hf"
set "HF_HUB_DISABLE_XET=1"
set "PYTHONUTF8=1"
if not exist ".venv\Scripts\python.exe" python -m venv .venv
if errorlevel 1 goto failed
.venv\Scripts\python.exe -m pip install --only-binary=:all: faster-whisper==1.2.1 av==14.2.0
if errorlevel 1 goto failed
.venv\Scripts\python.exe -c "import server;server.engine();print('Whisper ready')"
if errorlevel 1 goto failed
echo Testing existing Ollama. Open Ollama first.
python -u CheckModel.py
pause
exit /b
:failed
echo Speech setup failed. Check network and disk space. Run.cmd still works with reviewed files.
pause
