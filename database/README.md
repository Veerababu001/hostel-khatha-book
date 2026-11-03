# Database layer

This directory is the database deployment boundary for the Hostel Khatha application.

## Source of truth

Use the versioned files in `migrations/` for environment deployment:

1. `V1` through `V5` create the six agreed tables, keys, constraints, and indexes.
2. `V6__create_dashboard_views.sql` creates dashboard reporting views.
3. `V7__enforce_one_active_admission.sql` enforces active admission uniqueness.
4. `V8__synchronize_bed_status.sql` synchronizes bed status automatically.

The migration files are the single source of truth. A separate standalone schema script is intentionally not maintained because it can drift from the migration history.

## Environments

- Development: migrations plus optional `seed/development_seed.sql`.
- Staging: migrations only unless test data is explicitly approved.
- Production: migrations only; never load development seed data.

## Deployment contract

The application must provide a MySQL 8.0-compatible database/schema through its connection configuration. The migration runner owns schema changes. Credentials must be supplied by the deployment platform or secret manager, never committed to this repository.

## Database folders

- `migrations/` — versioned, forward-only schema changes.
- `seed/` — non-production development data.
- `tests/` — repeatable smoke and integrity checks.

`flyway.conf` contains only non-secret local connectivity settings. Credentials must be supplied through `FLYWAY_USER` and `FLYWAY_PASSWORD` environment variables or the DevOps secret store.

The bed-status trigger in `V8` is included because its business rule was explicitly approved. Stored functions and procedures are not included until the backend contract requires them.
