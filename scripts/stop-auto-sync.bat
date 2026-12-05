@echo off
if exist "%~dp0..\.git-auto-sync.lock" (
  for /f "usebackq delims=" %%p in ("%~dp0..\.git-auto-sync.lock") do (
    taskkill /PID %%p /F >nul 2>&1
  )
  del /Q "%~dp0..\.git-auto-sync.lock" >nul 2>&1
  echo Stopped JMJ Welding Works GitHub auto-sync watcher.
) else (
  echo Auto-sync watcher is not running.
)
