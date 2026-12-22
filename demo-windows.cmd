@echo off
cd /d "%~dp0"
where node >nul 2>&1 || (echo Install Node.js 22 or 24 first. & pause & exit /b 1)
call npm.cmd ci || (pause & exit /b 1)
call npm.cmd run demo
pause
