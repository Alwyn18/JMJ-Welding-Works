@echo off
start "" /B powershell.exe -NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File "%~dp0git-auto-sync.ps1"
echo JMJ Welding Works GitHub auto-sync started in background.
