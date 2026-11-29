# RecoilLab Development Roadmap

This roadmap tracks the next product milestones for the research-first encyclopedia. Milestones are outcome-based; no calendar dates are assigned until scope and dependencies are verified.

## Delivery principles

- Keep changes on `chore/initial-recoillab-scaffold` until explicitly asked to merge; do not merge into `main`.
- Preserve historical provenance. Prefer archiving or marking records inactive over deleting entities that may be referenced.
- Keep public pages limited to published records and reviewed evidence.
- Keep the archive descriptive and historical. Do not add construction, conversion, modification or operational guidance.
- Education only: no sales, marketplace features, affiliate/dealer referrals, sponsored rankings, purchase calls to action or commercial promotion. External links must support research and learning.
- Judge success by educational completeness, accuracy, accessibility and evidence quality—not commercial conversion.
- Every code update must review `run.bat`. Update it whenever setup, migrations, dependencies, validation commands, local services or startup URLs change. For documentation-only work, no script change is required unless the user asks otherwise.

## Completed foundation

- **M01 — Repository foundation:** Next.js, FastAPI, PostgreSQL, migrations, workspace and CI.
- **M02 — Encyclopedia data foundation:** firearm, manufacturer, designer, country, category, cartridge, variant, event, source and evidence entities; public read API.
- **M03 — Editorial administration foundation:** administrator authentication, firearm drafts, sources, claims, media-rights review and revision history.
- **M03a — Admin workspace and catalogs:** web admin dashboard plus manufacturer and designer create/list/edit screens.

## Upcoming milestones

### M04 — Firearm relationship management
**Priority: Next**

- Add admin selectors for country, category and manufacturer on firearm records.
- Add multi-select designer associations and safe relationship update APIs.
- Validate referenced IDs and reject missing or invalid entities with clear errors.
- Record relationship changes in the editorial audit trail.
- Display linked manufacturers, designers and countries on firearm profiles.
- Add API and UI tests for add, change, remove and invalid-reference cases.

**Acceptance:** An editor can create or edit a firearm, associate one manufacturer and multiple designers, save it, reopen it and see the same relationships. Public pages show links only for published firearm records and published related entities.

### M05 — Cartridge and variant management

- Add authenticated CRUD screens and APIs for cartridge records and firearm variants.
- Link cartridges and variants to firearm records without duplicating their shared descriptions.
- Capture model/variant date distinctions and sourced notes.
- Show linked cartridge and variant information on firearm profiles.
- Add validation, uniqueness and relationship tests.

**Acceptance:** Editors can maintain cartridges and variants as reusable records and attach them to the correct firearm entry.

### M06 — Historical events and service chronology

- Add admin event creation/editing and firearm-event associations.
- Support date precision (known day, year-only, approximate or disputed) rather than inventing exact dates.
- Build a chronological public timeline with links to related published records.
- Preserve event source references and editorial notes.

**Acceptance:** A documented historical event can be connected to multiple firearms and appears in a correctly ordered public timeline with uncertainty represented accurately.

### M07 — Public manufacturer and designer profiles

- Build public detail pages for manufacturers and designers.
- Show sourced biographies, dates, country associations and related published firearms.
- Add archive cross-navigation and search entry points.
- Avoid publishing empty or unsupported profile claims.

**Acceptance:** Public visitors can navigate from a firearm to its manufacturer/designer and back to the relevant published firearm collection.

### M08 — Editorial quality and contributor workflow

- Add secure administrator-managed contributor/editor accounts and role changes.
- Improve review queues, reviewer notes and source-claim decisions.
- Add completeness checks before review and publish.
- Ensure all important state and relationship changes are audit logged.
- Add tests for role restrictions and publication requirements.

**Acceptance:** Contributors can prepare drafts; editors can review and publish; every editorial transition is attributable and test-covered.

### M09 — Media library and rights governance

- Move beyond URL-only media records toward a controlled media-storage workflow.
- Track creator, rights holder, license, source, attribution, permitted use and review status.
- Provide image previews and reusable media assignments.
- Prevent publication of unreviewed or inadequately documented assets.

**Acceptance:** Every published image has a reviewed rights record and visible attribution where required.

### M10 — Search and archive discovery

- Add global search across firearms, manufacturers, designers, cartridges and events.
- Add faceted filters, sorting, pagination and useful empty/error states.
- Improve indexing for common search fields and verify query performance.
- Keep unpublished content out of public search responses.

**Acceptance:** Visitors can discover published records across entity types using one search experience and filters.

### M11 — Research ingestion and data quality

- Add validated CSV/JSON import with preview, error report and explicit commit step.
- Detect likely duplicate entities and conflicting identifiers.
- Preserve source/provenance metadata for every imported record.
- Add safe export and bulk validation reports.

**Acceptance:** Editors can stage a dataset, inspect all changes and errors, then deliberately import it without silently overwriting existing records.

### M12 — Production readiness and operations

- Harden authentication (secure cookie/session strategy, expiry and revocation), rate limits and security headers.
- Define production secrets, environment validation and CORS policy.
- Add structured logs, health monitoring, backups and restore documentation.
- Add deployment/staging pipeline and operational runbooks.
- Run dependency, migration, accessibility and security checks.

**Acceptance:** A repeatable staging deployment can be restored from backup and passes documented security and release checks.

## Recommended execution order

M04 → M05 → M06 → M07 → M08 → M09 → M10 → M11 → M12.

M04 is the next implementation target. No deadline is implied by this sequence.
