@echo off
setlocal EnableExtensions
title RecoilLab - Sync, Setup and Run

REM Keep this script in the RecoilLab repository root.
set "ROOT=%~dp0"
set "FEATURE_BRANCH="
set "PYTHON_CMD="
set "PNPM_VERSION="
set "JS_DEPENDENCY_MODE="
set "ADMIN_SETUP=not requested"
set "FRONTEND_COMMAND="
set "GIT_PREFIX="
set "LOCAL_SHA="
set "REMOTE_SHA="

pushd "%ROOT%" || exit /b 1

echo.
echo =========================================================
echo       RECOILLAB - COMPLETE SYNC, SETUP AND RUN
echo =========================================================
echo.

REM Check tools before invoking them.
where git >nul 2>&1
if errorlevel 1 (
  echo ERROR: Git was not found in PATH.
  goto :fail
)
where node >nul 2>&1
if errorlevel 1 (
  echo ERROR: Node.js was not found. Install Node.js 20.9 or newer.
  goto :fail
)
where npm >nul 2>&1
if errorlevel 1 (
  echo ERROR: npm was not found. Repair your Node.js installation.
  goto :fail
)
where docker >nul 2>&1
if errorlevel 1 (
  echo ERROR: Docker was not found. Install Docker Desktop.
  goto :fail
)
where powershell >nul 2>&1
if errorlevel 1 (
  echo ERROR: Windows PowerShell was not found. It is required for startup checks.
  goto :fail
)

node -e "const [major,minor]=process.versions.node.split('.').map(Number); process.exit(major > 20 || (major === 20 && minor >= 9) ? 0 : 1)"
if errorlevel 1 (
  echo ERROR: Node.js 20.9 or newer is required by this launcher.
  node --version
  goto :fail
)
echo Node.js:
node --version
echo npm:
call npm --version

docker compose version >nul 2>&1
if errorlevel 1 (
  echo ERROR: Docker Compose v2 is unavailable. Update Docker Desktop.
  goto :fail
)

REM Verify that this file is running from the repository root.
git rev-parse --is-inside-work-tree >nul 2>&1
if errorlevel 1 (
  echo ERROR: This file must be placed in the RecoilLab repository root.
  goto :fail
)
for /f "delims=" %%P in ('git rev-parse --show-prefix 2^>nul') do set "GIT_PREFIX=%%P"
if not "%GIT_PREFIX%"=="" (
  echo ERROR: Move run.bat to the repository root and run it there.
  goto :fail
)

REM Never switch branches or pull over local tracked edits.
git diff --quiet
if errorlevel 1 (
  echo ERROR: Tracked files have uncommitted changes. Commit or stash them first.
  git status --short
  goto :fail
)
git diff --cached --quiet
if errorlevel 1 (
  echo ERROR: Staged changes were found. Commit or unstage them first.
  git status --short
  goto :fail
)

echo.
echo [1/8] Syncing the complete repository from GitHub...
git fetch --prune origin
if errorlevel 1 (
  echo ERROR: GitHub fetch failed. Check internet access and repository permissions.
  goto :fail
)
for /f "delims=" %%B in ('git branch --show-current') do set "FEATURE_BRANCH=%%B"
if not defined FEATURE_BRANCH (
  echo ERROR: No active Git branch was detected. Check out a branch before running this file.
  goto :fail
)
echo Using the current branch; run.bat will not switch branches.
echo Current branch: %FEATURE_BRANCH%
git show-ref --verify --quiet "refs/remotes/origin/%FEATURE_BRANCH%"
if errorlevel 1 (
  echo ERROR: origin/%FEATURE_BRANCH% does not exist.
  echo Push or configure the upstream branch before running this file.
  goto :fail
)

git pull --ff-only origin "%FEATURE_BRANCH%"
if errorlevel 1 (
  echo ERROR: The local branch could not be fast-forwarded safely.
  echo Check local and remote Git history before continuing.
  goto :fail
)

for /f "delims=" %%H in ('git rev-parse HEAD') do set "LOCAL_SHA=%%H"
for /f "delims=" %%H in ('git rev-parse "origin/%FEATURE_BRANCH%"') do set "REMOTE_SHA=%%H"
if not "%LOCAL_SHA%"=="%REMOTE_SHA%" (
  echo ERROR: Local source code is not identical to the GitHub branch.
  echo Local:  %LOCAL_SHA%
  echo Remote: %REMOTE_SHA%
  goto :fail
)
echo Repository source sync verified.
echo Branch: %FEATURE_BRANCH%
echo Commit: %LOCAL_SHA%

REM Create .env only when absent. Never overwrite local configuration.
if not exist ".env" (
  if not exist ".env.example" (
    echo ERROR: Neither .env nor .env.example exists.
    goto :fail
  )
  echo Creating .env from .env.example...
  copy ".env.example" ".env" >nul
  if errorlevel 1 goto :fail
) else (
  echo Existing .env found; preserving it.
)

REM Next.js runs from apps/web, so pass the root .env API URL into its process.
set "NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:8000/api/v1"
for /f "usebackq tokens=1,* delims==" %%A in (".env") do (
  if "%%A"=="NEXT_PUBLIC_API_BASE_URL" set "NEXT_PUBLIC_API_BASE_URL=%%B"
)
if not defined NEXT_PUBLIC_API_BASE_URL set "NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:8000/api/v1"
echo Frontend API target: %NEXT_PUBLIC_API_BASE_URL%

echo.
echo [2/8] Checking and synchronizing JavaScript dependencies...
where pnpm >nul 2>&1
if errorlevel 1 (
  echo pnpm not found. Installing repository-pinned pnpm 9.15.0...
  call npm install --global pnpm@9.15.0
  if errorlevel 1 goto :fail
)
for /f "delims=" %%V in ('pnpm --version 2^>nul') do set "PNPM_VERSION=%%V"
if not "%PNPM_VERSION%"=="9.15.0" (
  echo Aligning pnpm to the repository-pinned version 9.15.0...
  call npm install --global pnpm@9.15.0
  if errorlevel 1 goto :fail
  set "PNPM_VERSION="
  for /f "delims=" %%V in ('pnpm --version 2^>nul') do set "PNPM_VERSION=%%V"
)
if not "%PNPM_VERSION%"=="9.15.0" (
  echo ERROR: Could not activate pnpm 9.15.0.
  goto :fail
)
git ls-files --error-unmatch pnpm-lock.yaml >nul 2>&1
if not errorlevel 1 (
  echo Tracked lockfile found. Installing exact locked JavaScript dependency versions...
  set "JS_DEPENDENCY_MODE=tracked lockfile"
  call pnpm install --frozen-lockfile
) else (
  echo WARNING: This repository has no committed pnpm-lock.yaml.
  echo Resolving JavaScript dependencies from package.json. pnpm may create a local lockfile.
  set "JS_DEPENDENCY_MODE=package manifests; no committed lockfile"
  call pnpm install
)
if errorlevel 1 (
  echo ERROR: JavaScript dependency synchronization failed.
  goto :fail
)
call pnpm --filter @recoillab/web typecheck
if errorlevel 1 (
  echo ERROR: Frontend TypeScript typecheck failed.
  goto :fail
)

echo.
echo [3/8] Checking Python version and synchronizing backend dependencies...
where py >nul 2>&1
if not errorlevel 1 (
  py -3.13 --version >nul 2>&1
  if not errorlevel 1 set "PYTHON_CMD=py -3.13"
  if not defined PYTHON_CMD (
    py -3.12 --version >nul 2>&1
    if not errorlevel 1 set "PYTHON_CMD=py -3.12"
  )
  if not defined PYTHON_CMD (
    py -3.11 --version >nul 2>&1
    if not errorlevel 1 set "PYTHON_CMD=py -3.11"
  )
)
if not defined PYTHON_CMD (
  where python >nul 2>&1
  if errorlevel 1 (
    echo ERROR: Python 3.11 or newer was not found.
    goto :fail
  )
  set "PYTHON_CMD=python"
)
%PYTHON_CMD% -c "import sys; raise SystemExit(0 if sys.version_info >= (3,11) else 1)"
if errorlevel 1 (
  echo ERROR: RecoilLab requires Python 3.11 or newer.
  %PYTHON_CMD% --version
  goto :fail
)
%PYTHON_CMD% --version

if not exist "apps\api\.venv\Scripts\python.exe" (
  echo Creating backend virtual environment...
  %PYTHON_CMD% -m venv "apps\api\.venv"
  if errorlevel 1 goto :fail
)
"apps\api\.venv\Scripts\python.exe" -c "import sys; raise SystemExit(0 if sys.version_info >= (3,11) else 1)"
if errorlevel 1 (
  echo ERROR: Existing apps\api\.venv uses an unsupported Python version.
  echo Recreate that virtual environment manually with Python 3.11 or newer.
  goto :fail
)

cd /d "%ROOT%apps\api"
call .venv\Scripts\activate.bat
if errorlevel 1 goto :fail
python -m pip install --upgrade pip
if errorlevel 1 goto :fail
python -m pip install -e ".[dev]"
if errorlevel 1 (
  echo ERROR: Backend dependency installation failed.
  goto :fail
)
cd /d "%ROOT%"

echo.
echo [4/8] Starting PostgreSQL and verifying database readiness...
docker compose up -d db
if errorlevel 1 (
  echo ERROR: PostgreSQL could not be started.
  echo Make sure Docker Desktop is running.
  goto :fail
)
set /a DB_WAIT=0
:wait_for_db
docker compose exec -T db pg_isready -U recoillab -d recoillab >nul 2>&1
if not errorlevel 1 goto :db_ready
set /a DB_WAIT+=1
if %DB_WAIT% GEQ 30 (
  echo ERROR: PostgreSQL did not become ready within 60 seconds.
  docker compose ps
  goto :fail
)
timeout /t 2 /nobreak >nul
goto :wait_for_db

:db_ready
echo PostgreSQL is accepting connections.

echo.
echo [5/8] Applying migrations, checking schema, seeding and running API tests...
cd /d "%ROOT%apps\api"
call .venv\Scripts\activate.bat
call alembic upgrade head
if errorlevel 1 (
  echo ERROR: Database migrations failed.
  goto :fail
)
call alembic check
if errorlevel 1 (
  echo ERROR: Database schema does not match the SQLAlchemy models.
  goto :fail
)
call python ..\..\scripts\seed_database.py
if errorlevel 1 (
  echo ERROR: Database seed failed.
  goto :fail
)
call pytest -q
if errorlevel 1 (
  echo ERROR: API tests failed.
  goto :fail
)
cd /d "%ROOT%"

echo.
echo [6/8] Optional administrator bootstrap...
choice /C YN /M "Create the first RecoilLab administrator now?"
if errorlevel 2 goto :admin_skipped
cd /d "%ROOT%apps\api"
call .venv\Scripts\activate.bat
python scripts\create_admin.py
if errorlevel 1 (
  set "ADMIN_SETUP=not completed"
  echo WARNING: Admin bootstrap did not complete. The project can still run.
) else (
  set "ADMIN_SETUP=created"
)
cd /d "%ROOT%"
goto :admin_done

:admin_skipped
set "ADMIN_SETUP=skipped"

:admin_done
echo.
echo Select frontend runtime:
choice /C PD /M "P = optimized production mode; D = development mode with hot reload"
if errorlevel 2 (
  set "FRONTEND_COMMAND=pnpm --filter @recoillab/web dev"
) else (
  echo Building optimized production frontend...
  call pnpm --filter @recoillab/web build
  if errorlevel 1 (
    echo ERROR: Production frontend build failed.
    goto :fail
  )
  set "FRONTEND_COMMAND=pnpm --filter @recoillab/web start"
)

echo.
echo [7/8] Checking local ports and starting both project services...
powershell -NoProfile -ExecutionPolicy Bypass -Command "$busy = @(Get-NetTCPConnection -State Listen -LocalPort 3000,8000 -ErrorAction SilentlyContinue); if ($busy.Count -gt 0) { $busy | ForEach-Object { Write-Output ('Port ' + $_.LocalPort + ' is already in use by PID ' + $_.OwningProcess) }; exit 1 }"
if errorlevel 1 (
  echo ERROR: Port 3000 or 8000 is already in use.
  echo Close the previous RecoilLab server windows and rerun this file.
  goto :fail
)

start "RecoilLab API - 8000" cmd /d /k "cd /d ""%ROOT%apps\api"" && call .venv\Scripts\activate.bat && python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000"
if errorlevel 1 (
  echo ERROR: Could not launch the API console.
  goto :fail
)
start "RecoilLab Web - 3000" cmd /d /k "cd /d ""%ROOT%"" && %FRONTEND_COMMAND%"
if errorlevel 1 (
  echo ERROR: Could not launch the frontend console.
  goto :fail
)

echo.
echo [8/8] Verifying that the API, database and frontend are responding...
call :wait_for_http "http://127.0.0.1:8000/health"
if errorlevel 1 (
  echo ERROR: RecoilLab API did not respond successfully.
  echo Check the RecoilLab API console for startup errors.
  goto :fail
)
call :wait_for_http "http://127.0.0.1:8000/health/database"
if errorlevel 1 (
  echo ERROR: API is running, but its database health check failed.
  echo Check the API console and Docker Compose logs.
  goto :fail
)
call :wait_for_http "http://127.0.0.1:3000/"
if errorlevel 1 (
  echo ERROR: RecoilLab frontend did not respond successfully.
  echo Check the RecoilLab Web console for startup errors.
  goto :fail
)

REM Final source sync check prevents a success message on a stale local checkout.
for /f "delims=" %%H in ('git rev-parse HEAD') do set "LOCAL_SHA=%%H"
for /f "delims=" %%H in ('git rev-parse "origin/%FEATURE_BRANCH%"') do set "REMOTE_SHA=%%H"
if not "%LOCAL_SHA%"=="%REMOTE_SHA%" (
  echo ERROR: GitHub changed during setup. Run the updater again before relying on this checkout.
  goto :fail
)

echo.
echo =========================================================
echo          RECOILLAB IS RUNNING - ALL CHECKS PASSED
echo =========================================================
echo Repository: %FEATURE_BRANCH%
echo Synced commit: %LOCAL_SHA%
echo JavaScript package manager: pnpm %PNPM_VERSION%
echo Dependency mode: %JS_DEPENDENCY_MODE%
echo Python environment:
cd /d "%ROOT%apps\api"
.venv\Scripts\python.exe --version
cd /d "%ROOT%"
echo Admin bootstrap: %ADMIN_SETUP%
echo.
echo API:      http://127.0.0.1:8000
echo API docs: http://127.0.0.1:8000/docs
echo Database: http://127.0.0.1:8000/health/database
echo Frontend: http://localhost:3000
echo Admin:    http://localhost:3000/admin
echo Catalog:  http://localhost:3000/admin/catalog
echo.
echo Both API and frontend returned HTTP 200.
echo GitHub source sync and frontend dependency installation were verified.
echo Database migrations, schema check, seed and API tests passed.
echo =========================================================
echo.
popd
pause
exit /b 0

:wait_for_http
powershell -NoProfile -ExecutionPolicy Bypass -Command "$ProgressPreference='SilentlyContinue'; for ($i = 0; $i -lt 30; $i++) { try { $response = Invoke-WebRequest -UseBasicParsing -Uri '%~1' -TimeoutSec 3; if ($response.StatusCode -eq 200) { exit 0 } } catch { }; Start-Sleep -Seconds 2 }; exit 1"
exit /b %ERRORLEVEL%

:fail
echo.
echo =========================================================
echo RecoilLab setup did NOT complete.
echo One or more required checks failed. Read the error above.
echo Running server consoles, if opened, were left visible for diagnosis.
echo =========================================================
echo.
pause
popd
exit /b 1
