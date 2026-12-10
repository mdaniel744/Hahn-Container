@echo off
setlocal
cd /d "%~dp0"
if not exist var mkdir var
where node > var\launcher.log 2>&1
node --version >> var\launcher.log 2>&1
if not exist var\store.sqlite (
  call npm.cmd run import >> var\launcher.log 2>&1
  if errorlevel 1 goto failed
)
if not exist .next\BUILD_ID (
  call npm.cmd run build >> var\launcher.log 2>&1
  if errorlevel 1 goto failed
)
echo Hahn Container - http://127.0.0.1:4391/
call npm.cmd start >> var\launcher.log 2>&1
if errorlevel 1 goto failed
exit /b 0
:failed
type var\launcher.log
pause
exit /b 1
