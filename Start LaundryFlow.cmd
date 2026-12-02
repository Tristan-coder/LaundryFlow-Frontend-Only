@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>&1
if errorlevel 1 (
  echo Node.js is required. Install Node.js 24 LTS and run this file again.
  pause
  exit /b 1
)
if not exist "dist\index.html" (
  echo The included dist folder is missing. Extract the complete ZIP first.
  pause
  exit /b 1
)
set PORT=4173
echo Open http://127.0.0.1:4173 in your browser.
node scripts\serve.mjs
pause
