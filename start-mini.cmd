@echo off
setlocal
cd /d "%~dp0"
node -e "process.exit(Number(process.versions.node.split('.')[0]) >= 24 ? 0 : 1)" >nul 2>&1
if errorlevel 1 (
    echo Node.js 24 or newer is required.
    pause
    exit /b 1
)
node server/start-mini.mjs %*
if errorlevel 1 (
    pause
    exit /b 1
)
