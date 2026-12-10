@echo off
setlocal
cd /d "%~dp0"
if not exist var mkdir var
node scripts\stop-local.mjs > var\restart.log 2>&1
if errorlevel 1 (
  type var\restart.log
  pause
  exit /b 1
)
call Start-Hahn.cmd
