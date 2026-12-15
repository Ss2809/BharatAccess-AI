@echo off
setlocal
cd /d "%~dp0" || goto fail
where node >nul 2>&1 || goto neednode
where npm.cmd >nul 2>&1 || goto neednode
node -e "process.exit(Number(process.versions.node.split('.')[0])>=22?0:1)" || goto neednode
set "PYTHON=%CD%\.venv\Scripts\python.exe"
set "CHECK=import sys,struct,venv;sys.exit(not (sys.version_info.major==3 and 10<=sys.version_info.minor<=14 and struct.calcsize('P')==8))"
if exist "%PYTHON%" (
  "%PYTHON%" -c "%CHECK%" >nul 2>&1
  if not errorlevel 1 goto deps
)
set "FOUND="
for %%V in (312 313 311 314 310) do (
  if not defined FOUND call :probe "%LocalAppData%\Programs\Python\Python%%V\python.exe"
  if not defined FOUND call :probe "%ProgramFiles%\Python%%V\python.exe"
)
for %%V in (3.12 3.13 3.11 3.14 3.10) do if not defined FOUND call :probe py -%%V
if not defined FOUND call :probe python
if not defined FOUND call :probe python3
if not defined FOUND goto needpython
if not exist "%PYTHON%" goto fail
goto deps

:probe
%* -c "%CHECK%" >nul 2>&1
if errorlevel 1 exit /b 0
echo Creating project environment with %*
%* -m venv .venv
if errorlevel 1 exit /b 1
set "FOUND=yes"
exit /b 0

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
echo Could not find a usable 64-bit Python 3.10 to 3.14 with venv.
echo To install Python 3.12, run this command in CMD:
echo winget install -e --id Python.Python.3.12
echo Then reopen CMD in this folder and run start-windows.cmd again.
:fail
echo Setup stopped. Check the message above.
pause
exit /b 1
