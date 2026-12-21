@echo off
rem Double-click this file to set up and run the project.
rem ExecutionPolicy Bypass applies to this one script only; it doesn't change
rem any setting on your machine.
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0run.ps1" %*
set EXITCODE=%ERRORLEVEL%
if not "%EXITCODE%"=="0" (
    echo.
    echo Something went wrong. The message above says what to fix.
    pause
)
exit /b %EXITCODE%
