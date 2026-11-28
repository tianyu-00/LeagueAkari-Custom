@echo off
setlocal
rem Builds League Akari for Windows. Double-click this file, or run it from a terminal.
rem Output: the "dist" folder next to this script.

cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js was not found. Install Node.js 20 or newer from https://nodejs.org and try again.
  goto :fail
)

set "YARN=node .yarn\releases\yarn-4.18.0.cjs"

echo.
echo [1/4] Pulling the latest changes...
git pull
if errorlevel 1 (
  echo git pull failed, continuing with the files you already have.
)

echo.
echo [2/4] Installing dependencies...
call %YARN% install
if errorlevel 1 goto :fail

echo.
echo [3/4] Making sure Electron is downloaded...
if not exist "node_modules\electron\dist\electron.exe" (
  node node_modules\electron\install.js
  if errorlevel 1 goto :fail
)

echo.
echo [4/4] Building (this takes a few minutes)...
call %YARN% build:win
if errorlevel 1 goto :fail

echo.
echo Build finished. Opening the dist folder...
if exist "dist" start "" "dist"
pause
exit /b 0

:fail
echo.
echo The build failed. Scroll up to see the error.
pause
exit /b 1
