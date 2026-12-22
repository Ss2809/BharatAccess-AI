@echo off
cd /d "%~dp0"
where node >nul 2>&1 || (echo Install Node.js 22 or 24 for the practice form. & pause & exit /b 1)
node practice.cjs
pause
