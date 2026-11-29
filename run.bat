@echo off
setlocal EnableExtensions
title RecoilLab - Update and Setup

REM Place this file in the RecoilLab repository root and run it.
set "ROOT=%~dp0"
set "FEATURE_BRANCH=chore/initial-recoillab-scaffold"
pushd "%ROOT%" || goto :fail

echo.
echo ===============================================
echo       RECOILLAB - UPDATE AND LOCAL SETUP
echo ===============================================
echo.

REM Confirm that the batch file is running from a Git repository.
git rev-parse --is-inside-work-tree >nul 2>&1
if errorlevel 1 (
  echo ERROR: This file must be placed in the RecoilLab Git repository root.
  goto :fail
)

REM Do not pull over modified or staged tracked files. The batch file itself
REM may be untracked in the repository root, so untracked files are not checked here.
git diff --quiet
if errorlevel 1 (
  echo ERROR: You have modified tracked files. Commit or stash them first.
  git status --short
  goto :fail
)
git diff --cached --quiet
if errorlevel 1 (
  echo ERROR: You have staged changes. Commit or unstage them first.
  git status --short
  goto :fail
)

where git >nul 2>&1
if errorlevel 1 (
  echo ERROR: Git was not found in PATH.
  goto :fail
)

echo [1/8] Fetching latest remote branches...
git fetch origin
if errorlevel 1 goto :fail

REM Keep this development branch as the working branch; do not switch to main.
echo [2/8] Switching to the RecoilLab development branch...
git show-ref --verify --quiet "refs/heads/%FEATURE_BRANCH%"
if errorlevel 1 (
  git switch --track "origin/%FEATURE_BRANCH%"
) else (
  git switch "%FEATURE_BRANCH%"
)
if errorlevel 1 goto :fail

echo [3/8] Pulling origin main into the current development branch...
git config pull.rebase false
git pull origin main
if errorlevel 1 (
  echo ERROR: Could not pull origin main. Resolve any Git conflict, then rerun.
  goto :fail
)

echo [4/8] Fast-forwarding the development branch from GitHub...
git pull --ff-only origin "%FEATURE_BRANCH%"
if errorlevel 1 (
  echo ERROR: The development branch cannot be fast-forwarded safely.
  echo Check local and remote branch history before continuing.
  goto :fail
)

REM Create local environment file only when it does not already exist.
if not exist ".env" (
  echo Creating local .env from .env.example...
  copy ".env.example" ".env" >nul
  if errorlevel 1 goto :fail
) else (
  echo Existing .env found; leaving it unchanged.
)

echo [5/8] Installing frontend dependencies...
where pnpm >nul 2>&1
if errorlevel 1 (
  where npm >nul 2>&1
  if errorlevel 1 (
    echo ERROR: npm was not found. Install Node.js, then rerun.
    goto :fail
  )
  echo pnpm not found. Installing pnpm 9.15.0...
  call npm install -g pnpm@9.15.0
  if errorlevel 1 goto :fail
)
for /f "delims=" %%V in ('pnpm --version') do set "PNPM_VERSION=%%V"
if not "%PNPM_VERSION%"=="9.15.0" (
  echo Aligning pnpm with the repository version 9.15.0...
  call npm install -g pnpm@9.15.0
  if errorlevel 1 goto :fail
)
call pnpm install
if errorlevel 1 goto :fail
echo Checking Admin Dashboard and Catalog Manager TypeScript...
call pnpm --filter @recoillab/web typecheck
if errorlevel 1 (
  echo ERROR: Frontend typecheck failed.
  goto :fail
)

echo [6/8] Creating/updating the Python backend environment...
if not exist "apps\api\.venv\Scripts\python.exe" (
  py -3.13 -m venv "apps\api\.venv" 2>nul
  if errorlevel 1 py -m venv "apps\api\.venv"
  if errorlevel 1 goto :fail
)

pushd "apps\api" || goto :fail
call .venv\Scripts\activate.bat
if errorlevel 1 goto :fail
python -m pip install --upgrade pip
if errorlevel 1 goto :fail
python -m pip install -e ".[dev]"
if errorlevel 1 goto :fail
popd


echo [7/8] Starting PostgreSQL and applying database setup...
where docker >nul 2>&1
if errorlevel 1 (
  echo ERROR: Docker was not found. Install/start Docker Desktop, then rerun.
  goto :fail
)
docker compose up -d db
if errorlevel 1 (
  echo ERROR: Docker Compose could not start PostgreSQL.
  echo Start Docker Desktop and make sure its engine is running.
  goto :fail
)

set "DB_HEALTH="
set /a DB_WAIT=0
:wait_for_db
for /f "delims=" %%H in ('docker inspect --format="{{.State.Health.Status}}" recoillab-postgres 2^>nul') do set "DB_HEALTH=%%H"
if /i "%DB_HEALTH%"=="healthy" goto :db_ready
set /a DB_WAIT+=1
if %DB_WAIT% GEQ 30 (
  echo ERROR: PostgreSQL did not become healthy within 60 seconds.
  docker compose ps
  goto :fail
)
timeout /t 2 /nobreak >nul
goto :wait_for_db

:db_ready
pushd "apps\api" || goto :fail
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
popd

echo.
choice /C YN /M "Create the first RecoilLab administrator now?"
if errorlevel 2 goto :skip_admin
pushd "apps\api" || goto :fail
call .venv\Scripts\activate.bat
python scripts\create_admin.py
if errorlevel 1 echo Admin creation was not completed. You can run it later from apps\api.
popd

:skip_admin
echo [8/8] Starting the RecoilLab development servers in separate CMD windows...
echo Admin dashboard: http://localhost:3000/admin
echo Catalog manager: http://localhost:3000/admin/catalog
echo Roadmap: https://github.com/deathkernel/RecoilLab/blob/chore/initial-recoillab-scaffold/docs/ROADMAP.md
echo Admin workspace includes firearms, sources, manufacturers, designers and media-rights review.
echo No database migration or new dependency is required for catalog management.
start "RecoilLab API - 8000" cmd /k "cd /d ""%ROOT%apps\api"" && call .venv\Scripts\activate.bat && uvicorn app.main:app --reload --port 8000"
start "RecoilLab Web - 3000" cmd /k "cd /d ""%ROOT%"" && pnpm --filter @recoillab/web dev"

echo.
echo ===============================================
echo RecoilLab setup completed successfully.
echo Frontend: http://localhost:3000
echo Backend:  http://127.0.0.1:8000/docs
echo DB check: http://127.0.0.1:8000/health/database
echo Admin UI: http://localhost:3000/admin
echo Catalog:  http://localhost:3000/admin/catalog
echo Roadmap:  docs/ROADMAP.md
echo ===============================================
echo.
echo NOTE: This script updates the feature branch. It does NOT merge into main.
popd
pause
exit /b 0

:fail
echo.
echo RecoilLab setup stopped because a command failed.
echo Read the error above, fix it, then run this file again.
pause
popd
exit /b 1