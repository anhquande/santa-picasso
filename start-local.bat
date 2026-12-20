@echo off
rem Start Santa Picasso in OFFLINE mode (Firebase Emulator). Double-click this file.
rem While online, run "start-local.bat update" once to download the offline build.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0start-local.ps1" %*
pause
