@echo off
setlocal
cd /d "%~dp0" || goto fail
where node >nul 2>&1 || goto neednode
where npm.cmd >nul 2>&1 || goto neednode
node -e "process.exit(Number(process.versions.node.split('.')[0])>=22?0:1)" || goto neednode
set "PYTHON=%CD%\.venv\Scripts\python.exe"
if exist "%PYTHON%" goto deps
py -3.12 -V >nul 2>&1
if errorlevel 1 goto fallback
py -3.12 -m venv .venv || goto fail
goto deps
:fallback
python -c "import sys;sys.exit(sys.version_info[:2] != (3,12))" >nul 2>&1 || goto needpython
python -m venv .venv || goto fail
:deps
"%PYTHON%" -m pip install --disable-pip-version-check -r requirements.txt || goto fail
if exist node_modules\.bin\esbuild.cmd goto ocr
call npm.cmd ci || goto fail
:ocr
if exist "%ProgramFiles%\Tesseract-OCR\tesseract.exe" set "PATH=%ProgramFiles%\Tesseract-OCR;%PATH%"
where tesseract >nul 2>&1 || echo OCR unavailable. Install Tesseract with English data for image scanning. Manual forms still work.
set "PORT=3000"
set "HOST=127.0.0.1"
echo Open http://localhost:3000 when the application startup completes. Press Ctrl+C to stop.
call npm.cmd start
if errorlevel 1 goto fail
exit /b 0
:neednode
echo Install Node.js 22 or 24 with npm, then run this launcher again.
goto fail
:needpython
echo Install Python 3.12 with the Python launcher or add Python 3.12 to PATH.
:fail
echo Setup stopped. Check the message above.
pause
exit /b 1
