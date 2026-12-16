@echo off
setlocal
cd /d "%~dp0"
node --version >nul 2>&1
if errorlevel 1 (
 echo Node.js 24.22 or newer is required.
 pause
 exit /b 1
)
node server/start-party.mjs
if errorlevel 1 pause
