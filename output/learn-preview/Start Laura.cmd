@echo off
setlocal
set "PATH=%ProgramFiles%\nodejs;%SystemRoot%\System32;%SystemRoot%\System32\WindowsPowerShell\v1.0;%PATH%"
cd /d "%~dp0..\.."
"%ProgramFiles%\nodejs\node.exe" backend\scripts\laura\launch.cjs
if errorlevel 1 pause
