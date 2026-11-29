# RecoilLab

**The Encyclopedia of Firearms** — a research-first digital archive covering historical and modern firearms.

RecoilLab is designed as a source-backed encyclopedia: each entry separates historical narrative, model identity, high-level published specifications, variants, media attribution, and citations. It is an informational archive, not a firearm construction, modification, or operational guide.

## Technology

- **Frontend:** Next.js App Router, TypeScript, Tailwind CSS
- **Backend:** Python, FastAPI, Pydantic, SQLAlchemy 2
- **Database:** PostgreSQL
- **Migrations:** Alembic
- **Tests:** Pytest and Vitest (frontend test setup added as the UI grows)
- **Workspace:** pnpm

## Repository layout

```text
apps/
  web/              Next.js public encyclopedia and editorial admin shell
  api/              FastAPI modular-monolith backend
packages/
  api-client/       Reserved for generated typed API client
data/
  seed/             Carefully sourced reference data
  imports/          Staging area for reviewed import files
docs/               Architecture, schema and editorial policy
scripts/            Maintenance and validation utilities
```

## Quick start

### Prerequisites

- Node.js 22 or newer
- pnpm 9 or newer
- Python 3.11 or newer
- PostgreSQL 16 or newer

### 1. Configure environment

Copy `.env.example` to `.env` and set a local PostgreSQL URL.

### 2. Start the backend

```bash
cd apps/api
python -m venv .venv
# Windows PowerShell: .venv\Scripts\Activate.ps1
# macOS/Linux: source .venv/bin/activate
pip install -e ".[dev]"
uvicorn app.main:app --reload --port 8000
```

API health: http://localhost:8000/health  
OpenAPI docs: http://localhost:8000/docs

### 3. Start the frontend

From the repository root:

```bash
pnpm install
pnpm --filter @recoillab/web dev
```

Frontend: http://localhost:3000

### 4. Run backend tests

```bash
cd apps/api
pytest
```

## Editorial principles

1. Cite every material historical or technical claim.
2. Distinguish confirmed facts, estimates, disputed accounts and unknown data.
3. Keep model-level facts separate from variant-specific facts.
4. Store image attribution, license and source metadata.
5. Publish only after editorial review.
6. Keep content descriptive and high-level; do not publish build, conversion, modification or operational instructions.

See [EDITORIAL_POLICY.md](docs/EDITORIAL_POLICY.md) and [ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Project status

Initial repository scaffold. Domain models, database migrations, search, editorial workflows and populated encyclopedia entries will be developed incrementally.
