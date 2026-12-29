@echo off
setlocal
set "SCRIPT=%~dp0keystack-client.ps1"
where pwsh >nul 2>nul
if errorlevel 1 goto winps
pwsh -NoLogo -NoProfile -ExecutionPolicy Bypass -File "%SCRIPT%" %*
exit /b %errorlevel%
:winps
powershell -NoLogo -NoProfile -ExecutionPolicy Bypass -File "%SCRIPT%" %*
exit /b %errorlevel%
