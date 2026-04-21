@echo off
setlocal EnableExtensions EnableDelayedExpansion
cd /d "%~dp0"

set "NO_PAUSE=0"
if /I "%~1"=="--no-pause" set "NO_PAUSE=1"

set "ROOT=%~dp0"
set "BACKEND=%ROOT%backend"
set "FRONTEND=%ROOT%frontend"
set "RUN_DIR=%ROOT%.run"

if not exist "%BACKEND%" (
  echo [ERROR] Missing backend directory: "%BACKEND%"
  goto :fail
)
if not exist "%FRONTEND%" (
  echo [ERROR] Missing frontend directory: "%FRONTEND%"
  goto :fail
)

where go >nul 2>nul
if errorlevel 1 (
  echo [ERROR] go not found. Please install Go and add it to PATH.
  goto :fail
)

where npm >nul 2>nul
if errorlevel 1 (
  echo [ERROR] npm not found. Please install Node.js and add it to PATH.
  goto :fail
)

if not exist "%RUN_DIR%" mkdir "%RUN_DIR%"

if not exist "%FRONTEND%\.env" (
  if exist "%FRONTEND%\.env.example" (
    copy /Y "%FRONTEND%\.env.example" "%FRONTEND%\.env" >nul
  )
)

if not exist "%FRONTEND%\node_modules" (
  echo [INFO] Installing frontend dependencies...
  pushd "%FRONTEND%"
  call npm install
  if errorlevel 1 (
    popd
    echo [ERROR] npm install failed.
    goto :fail
  )
  popd
)

echo [INFO] Cleaning ports 8080 and 5173...
powershell -NoProfile -Command "$ports=@(8080,5173); foreach($p in $ports){$c=Get-NetTCPConnection -LocalPort $p -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1; if($c){Stop-Process -Id $c.OwningProcess -Force -ErrorAction SilentlyContinue}}"

echo [INFO] Starting backend...
powershell -NoProfile -Command "Start-Process -FilePath 'go' -ArgumentList @('run','.') -WorkingDirectory '%BACKEND%'"

echo [INFO] Waiting for backend health check...
set "BACKEND_OK=0"
for /L %%i in (1,1,45) do (
  powershell -NoProfile -Command "try{$r=Invoke-RestMethod -Method Get -Uri 'http://127.0.0.1:8080/api/health' -TimeoutSec 2; if($r.status -eq 'ok'){exit 0}else{exit 1}}catch{exit 1}"
  if !errorlevel! == 0 (
    set "BACKEND_OK=1"
    goto :backend_ready
  )
  timeout /t 1 /nobreak >nul
)
:backend_ready
if "%BACKEND_OK%"=="0" (
  echo [ERROR] Backend failed to start.
  goto :fail
)

echo [INFO] Starting frontend...
powershell -NoProfile -Command "Start-Process -FilePath 'cmd.exe' -ArgumentList @('/c','npm run dev -- --host 127.0.0.1 --port 5173') -WorkingDirectory '%FRONTEND%'"

echo [INFO] Waiting for frontend page...
set "FRONTEND_OK=0"
for /L %%i in (1,1,45) do (
  powershell -NoProfile -Command "try{$r=Invoke-WebRequest -Uri 'http://127.0.0.1:5173' -UseBasicParsing -TimeoutSec 2; if($r.StatusCode -ge 200 -and $r.StatusCode -lt 500){exit 0}else{exit 1}}catch{exit 1}"
  if !errorlevel! == 0 (
    set "FRONTEND_OK=1"
    goto :frontend_ready
  )
  timeout /t 1 /nobreak >nul
)
:frontend_ready
if "%FRONTEND_OK%"=="0" (
  echo [ERROR] Frontend failed to start.
  goto :fail
)

echo.
echo Startup complete.
echo Frontend: http://127.0.0.1:5173
echo Backend : http://127.0.0.1:8080/api/health
echo.
if "%NO_PAUSE%"=="1" exit /b 0
pause
exit /b 0

:fail
echo.
if "%NO_PAUSE%"=="1" exit /b 1
pause
exit /b 1
