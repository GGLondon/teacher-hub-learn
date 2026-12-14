@echo off
setlocal
set "PATH=%ProgramFiles%\nodejs;%SystemRoot%\System32;%SystemRoot%\System32\WindowsPowerShell\v1.0;%PATH%"
cd /d "%~dp0..\.."
"%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -Command "try { $r=Invoke-WebRequest -UseBasicParsing -TimeoutSec 2 http://127.0.0.1:5306/board; if ($r.StatusCode -eq 200) {exit 0} } catch {} exit 1"
if errorlevel 1 (
  start "Learn local whiteboard" /min "%ProgramFiles%\nodejs\node.exe" backend\scripts\maya-live.cjs
  "%SystemRoot%\System32\timeout.exe" /t 3 /nobreak >nul
)
start "" "http://127.0.0.1:5306/board"
endlocal
