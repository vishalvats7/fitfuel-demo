@echo off
title FitFuel phone mode
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo   Node.js is not installed on this computer, so the site cannot start.
  echo   Install the "LTS" version from https://nodejs.org and open this file again.
  echo.
  pause
  exit /b 1
)
node phone.mjs
pause
