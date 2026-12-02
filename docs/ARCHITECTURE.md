# RecoilLab Architecture

## Shape
RecoilLab starts as a monorepo with a Next.js web application and a Python FastAPI modular monolith. PostgreSQL is the system of record. This keeps the first release operationally simple while retaining clear module boundaries.

## Backend module contract
Each domain module may contain:
- models.py: persistence models
- schemas.py: request and response contracts
- repository.py: database queries
- service.py: use cases and business rules
- router.py: HTTP endpoints

Modules must not reach into another module's database internals. Cross-domain work should go through service interfaces.

## Planned domains
Firearms; manufacturers and designers; categories; countries and places; variants; cartridges; historical events; sources and claim-level citations; media assets; search; editorial workflow and revisions.

## Data principles
A firearm model is not the same thing as a variant, manufacturer, cartridge, event or source. Store these as separately addressable entities and connect them with explicit relationships. Keep model-level facts separate from variant-specific facts.

Every material claim should be traceable to a source assertion. Record confidence and verification state without silently converting estimates into facts.

## Evolution
Start with one API process and one PostgreSQL database. Add external search or background processing only when measured workload justifies it. Keep media in object storage, not database blobs.
