# RecoilLab

**The Encyclopedia of Firearms** — a research-first digital archive covering historical and modern firearms.

RecoilLab separates model identity, historical narrative, high-level published specifications, variants, media attribution and citations. Its mission is comprehensive, evidence-based education—not selling. It is not a marketplace, sales channel, affiliate site or promotional platform. It does not provide purchase calls to action or dealer referrals. External links exist to support research and learning. RecoilLab is also not a firearm construction, modification or operational guide.

## Technology
- Frontend: Next.js App Router, TypeScript, Tailwind CSS
- Backend: Python, FastAPI, Pydantic, SQLAlchemy 2
- Database: PostgreSQL 16
- Migrations: Alembic
- Tests: Pytest
- Workspace: pnpm

## Repository layout
```text
apps/web/       Next.js public encyclopedia
apps/api/       FastAPI modular-monolith backend
packages/       Shared/generated client packages
data/           Sourced seed and import staging
docs/           Architecture, database, editorial policy and roadmap
scripts/        Database seeding and validation utilities
```

## Local setup

Prerequisites: Node.js 22+, pnpm 9+, Python 3.11+, Docker Desktop (recommended for PostgreSQL).

### 1. Configure the environment

From the repository root, in Windows Command Prompt:

```cmd
copy .env.example .env
```

The example credentials are local-development defaults only. Change the database password before exposing PostgreSQL outside localhost.

### 2. Start PostgreSQL

From the repository root:

```cmd
docker compose up -d db
docker compose ps
```

Wait until the `db` service reports healthy.

### 3. Install, migrate and start the backend

In Command Prompt:

```cmd
cd apps\api
py -m venv .venv
.venv\Scripts\activate
python -m pip install -e ".[dev]"
alembic upgrade head
python ..\..\scripts\seed_database.py
uvicorn app.main:app --reload --port 8000
```

API health: http://127.0.0.1:8000/health  
Database health: http://127.0.0.1:8000/health/database  
OpenAPI docs: http://127.0.0.1:8000/docs

For PowerShell, activate the environment with `.\.venv\Scripts\Activate.ps1` after entering `apps/api`.

### 4. Bulk-import firearm discovery records (optional)\n\nAfter the API dependencies are installed and PostgreSQL is running, open a terminal in `apps/api`. Preview the Wikidata import first, then run it:\n\n```cmd\npython ..\\..\\scripts\\import_wikidata_firearms.py --limit 1200 --dry-run\npython ..\\..\\scripts\\import_wikidata_firearms.py --limit 1200\n```\n\nThe importer queries Wikidata's public SPARQL service and adds up to 1,200 deduplicated discovery records. It is safe to rerun: records are matched by their Wikidata source and exact model name. New records stay **draft**, imported claims stay **unverified**, and no photos or technical specifications are copied. Drafts do not appear in the public archive until an editor verifies claims and publishes each record.\n\n### 5. Run the frontend

Open a second terminal at the repository root:

```cmd
pnpm install
pnpm --filter @recoillab/web dev
```

Frontend: http://localhost:3000

### 6. Run backend tests

From `apps/api` with the virtual environment activated:

```cmd
pytest -q
```

Tests use an isolated in-memory SQLite database and do not require the local PostgreSQL service.

## Public API

- `GET /api/v1/firearms/` — published firearm records; supports `q`, `category`, `country`, `manufacturer`, `offset` and `limit`.
- `GET /api/v1/firearms/{slug}` — one published firearm profile with variants, designers, cartridges, events and reviewed claim-level sources.
- `GET /api/v1/catalog/categories` — category taxonomy.
- `GET /api/v1/catalog/countries` — country catalogue.
- `GET /api/v1/catalog/manufacturers` — manufacturer directory.

New firearm records default to `draft`; only reviewed `published` records are returned publicly. Public profiles show verified or explicitly disputed claim records; unreviewed assertions remain out of the public article.

## Editorial principles
1. Cite material historical and technical claims.
2. Label confirmed, estimated, disputed and unknown facts clearly.
3. Separate model-level facts from variant-specific facts.
4. Track image rights, attribution and source metadata.
5. Publish only after editorial review.
6. Keep entries descriptive and high-level; do not publish build, conversion, modification or operational instructions.

See [ARCHITECTURE.md](docs/ARCHITECTURE.md), [DATABASE.md](docs/DATABASE.md), [EDITORIAL_POLICY.md](docs/EDITORIAL_POLICY.md) and the [development roadmap](docs/ROADMAP.md).

**Current status:** The database foundation, public read API, admin authentication, firearm editorial workflow, source/claim and media-rights review, and manufacturer/designer catalog management are implemented on the development branch. The next target is **M06 — Historical events and service chronology**. M05 is implemented and its CI checks are green. See the roadmap for acceptance criteria and subsequent milestones.
