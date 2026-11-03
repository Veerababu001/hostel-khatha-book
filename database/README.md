# Database layer

This directory is the database deployment boundary for the Hostel Khatha application.

## Source of truth

Use the versioned files in `migrations/` for environment deployment. The current migration order is:

1. `V1` through `V5` — core tables, keys, constraints, and table-level indexes.
2. `V6__create_dashboard_views.sql` — dashboard reporting views.
3. `V7__enforce_one_active_admission.sql` — active admission uniqueness rules.

Do not run `schema.sql` together with the migrations. It is a standalone bootstrap/reference script and overlaps with `V1` and `V2`.

## Environments

- Development: migrations plus optional sample data from `demo_data.sql`.
- Staging: migrations only unless test data is explicitly approved.
- Production: migrations only; never load demo data.

## Deployment contract

The application must provide a MySQL 8.0-compatible database/schema through its connection configuration. The migration runner owns schema changes. Credentials must be supplied by the deployment platform or secret manager, never committed to this repository.

## Database object areas

The subdirectories document where future database objects belong:

- `migrations/` — versioned, forward-only schema changes.
- `seeds/` — environment-specific non-production data.
- `routines/` — stored functions and procedures, when business logic is intentionally database-owned.
- `triggers/` — automatic data-maintenance rules, when approved.
- `indexes/` — index design notes and future index migrations.
- `tests/` — repeatable smoke and integrity checks.
- `operations/` — backup, restore, permissions, and release runbooks.

Do not add a function, procedure, or trigger only to satisfy a checklist. Add one when its business rule, owner, rollback strategy, and application interaction are documented.
