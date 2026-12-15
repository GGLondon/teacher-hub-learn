@echo off
setlocal
set "PATH=%ProgramFiles%\nodejs;%SystemRoot%\System32;%SystemRoot%\System32\WindowsPowerShell\v1.0;%PATH%"
cd /d "%~dp0"
:menu
cls
echo Teacher Hub Learn - standalone demo
echo.
echo 1. Laura - video tutor
echo 2. Laura - interactive whiteboard
echo 3. Laura - offline backup
echo 4. Jaz - tutor and student pilot
echo 5. Laura - portrait comparison
echo 6. Exit
"%SystemRoot%\System32\choice.exe" /c 123456 /n /m "Choose 1-6: "
if errorlevel 6 exit /b
if errorlevel 5 goto portraits
if errorlevel 4 goto pilot
if errorlevel 3 goto offline
if errorlevel 2 goto board
start "" "output\learn-preview\Start Laura.cmd"
exit /b
:board
call "output\learn-preview\Start Whiteboard.cmd"
exit /b
:offline
start "" "output\learn-preview\Maya.html"
exit /b
:portraits
call "output\learn-preview\Start Maya Live.cmd"
exit /b
:pilot
"%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -Command "try { $r=Invoke-WebRequest -UseBasicParsing -TimeoutSec 2 http://127.0.0.1:5286/learn/; if ($r.StatusCode -eq 200) {exit 0} } catch {} exit 1"
if errorlevel 1 (
 start "Learn pilot" /min "%ProgramFiles%\nodejs\node.exe" node_modules\vite\bin\vite.js frontend/learn-preview --base=/learn/ --host 127.0.0.1 --port 5286 --strictPort
 "%SystemRoot%\System32\timeout.exe" /t 3 /nobreak >nul
)
start "" "http://127.0.0.1:5286/learn/?as=jaz"
