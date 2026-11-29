# RecoilLab

**The Encyclopedia of Firearms** — a research-first digital archive covering historical and modern firearms.

RecoilLab separates model identity, historical narrative, high-level published specifications, variants, media attribution and citations. It is an informational archive, not a firearm construction, modification or operational guide.

## Stack
- Frontend: Next.js App Router, TypeScript, Tailwind CSS
- Backend: Python, FastAPI, Pydantic, SQLAlchemy 2
- Database: PostgreSQL
- Migrations: Alembic (foundation planned)
- Tests: Pytest
- Workspace: pnpm

## Quick start
Prerequisites: Node.js 22+, pnpm 9+, Python 3.11+, PostgreSQL 16+.

1. Copy `.env.example` to `.env` and configure PostgreSQL.
2. Backend: from `apps/api`, create a virtual environment, run `pip install -e ".[dev]"`, then `uvicorn app.main:app --reload --port 8000`.
3. Frontend: from repository root, run `pnpm install`, then `pnpm --filter @recoillab/web dev`.

Backend health: http://localhost:8000/health  
OpenAPI: http://localhost:8000/docs  
Frontend: http://localhost:3000

Run backend tests from `apps/api` with `pytest`.

## Editorial principles
1. Cite material historical and technical claims.
2. Label confirmed, estimated, disputed and unknown facts clearly.
3. Separate model-level facts from variant-specific facts.
4. Track image rights, attribution and source metadata.
5. Publish only after editorial review.
6. Keep entries descriptive and high-level; do not publish build, conversion, modification or operational instructions.

See [ARCHITECTURE.md](docs/ARCHITECTURE.md) and [EDITORIAL_POLICY.md](docs/EDITORIAL_POLICY.md).

**Status:** Initial repository scaffold. Domain models, migrations, search, editorial workflows and researched entries will be added incrementally.
