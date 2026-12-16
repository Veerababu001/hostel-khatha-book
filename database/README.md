# Database layer

This directory is the database deployment boundary for the Hostel Katha Book application.

## Source of truth

Use the versioned files in `migrations/` for environment deployment:

1. `V1` through `V5` create the six agreed tables, keys, constraints, and indexes.
2. `V6__create_dashboard_views.sql` creates dashboard reporting views.
3. `V7__enforce_one_active_admission.sql` enforces active admission uniqueness.
4. `V8__synchronize_bed_status.sql` synchronizes bed status automatically.
5. `V9__add_owner_scoped_financial_ledger.sql` adds owner-scoped hostellers, billing cycles, payment receipts, and dated hostel expenses.
6. `V10` through `V14` add owner-scoped phone uniqueness, hostel address details, historical turnover, password-reset tokens, and saved hostel elevation designs.

The migration files are the single source of truth. A separate standalone schema script is intentionally not maintained because it can drift from the migration history.

## Understand and audit the model

- [ERD](ERD.md) shows table relationships.
- [Data dictionary and gap register](DATA_DICTIONARY.md) documents columns, constraints, triggers, application-only rules, and concrete review findings.
- [Technical documentation](Hostel_Katha_Book_Database_Layer_Technical_Documentation.docx) summarizes the work, flows, gaps, risks, and decisions in Word format.
- [Migration rules](migrations/README.md) describe how to add future schema changes.

The gap register reflects the current migrations and backend behavior; treat it as an audit list for review before changing database policy.

## First local migration

The repository contains migrations `V1` through `V14`. On the first run against an empty database, Flyway applies them in order and records them in `flyway_schema_history`.

Before using the Windows wrapper, download and extract the Flyway CLI `13.11.1` distribution into `.tools/flyway-13.11.1` at the repository root. The `.tools/` directory is intentionally excluded from Git; each developer installs the local CLI separately.

1. Start the local MySQL 8 service.
2. Create the empty development database once, using a MySQL administrator account if it does not exist:

   ```sql
   CREATE DATABASE IF NOT EXISTS hostel_katha_book_dev
       CHARACTER SET utf8mb4
       COLLATE utf8mb4_0900_ai_ci;
   ```

3. Set `FLYWAY_USER` and `FLYWAY_PASSWORD` in the PowerShell session or your secret store. The account needs migration privileges on `hostel_katha_book_dev`; do not commit these credentials.
4. Make sure `JAVA_HOME` points to a supported JDK (or `java.exe` is on `PATH`). Then, from the repository root, inspect and apply the migrations:

   ```powershell
   & ".\database\flyway.cmd" info
   & ".\database\flyway.cmd" migrate
   & ".\database\flyway.cmd" validate
   ```

If MySQL rejects V7 trigger creation with error 1419 because binary logging is enabled, a local MySQL administrator can enable trigger creation for the running server with `SET GLOBAL log_bin_trust_function_creators = 1;`. This is a server-level development setting and resets when MySQL restarts; do not grant `SUPER` to the Flyway account. If a migration has already failed, first clean the failed database state before retrying.

V9 backfills `hostellers.owner_id` only when a hosteller's existing admissions point to exactly one owner. Rows with no admissions or admissions across multiple owners remain unassigned and should be reviewed and assigned before those records are used through the API.

The wrapper uses the installed JDK rather than Flyway's bundled JRE, which is broken in the current local Flyway archive.

`info` should show the migrations as pending before the first run and successful afterward. `migrate` also validates applied migration checksums before applying pending scripts. Do not use `baseline` for this empty development database; baselining is for an existing schema that Flyway did not create. The development seed is optional and should only be loaded after migration succeeds. To use it with API authentication, first create an owner account through `POST /api/v1/auth/signup`; the seed attaches sample rows to that registered email and does not insert an owner with a placeholder password hash.

## Environments

- Development: migrations plus optional `seed/development_seed.sql`.
- Staging: migrations only unless test data is explicitly approved.
- Production: migrations only; never load development seed data.

## Deployment contract

The application must provide a MySQL 8.0-compatible database/schema through its connection configuration. The migration runner owns schema changes. Credentials must be supplied by the deployment platform or secret manager, never committed to this repository.

The Spring Boot application is under `backend/`. It uses Hibernate `ddl-auto=validate` and has Spring Boot Flyway auto-migration disabled; schema changes are applied through the existing CLI/Jenkins migration process.

## Database folders

- `migrations/` — versioned, forward-only schema changes.
- `seed/` — non-production development data.
- `tests/` — repeatable smoke and integrity checks.

`flyway.conf` contains only non-secret local connectivity settings. Credentials must be supplied through `FLYWAY_USER` and `FLYWAY_PASSWORD` environment variables or the DevOps secret store.

The bed-status trigger in `V8` is included because its business rule was explicitly approved. Stored functions and procedures are not included until the backend contract requires them.

## Database checks

After migrations have been applied, validate recorded migration checksums with:

```powershell
& ".\database\flyway.cmd" validate
```

The read-only smoke queries can be run against the development database with a MySQL account that has `SELECT` access:

```powershell
Get-Content database/tests/smoke_test.sql | mysql --host=localhost --user=your-audit-user --password hostel_katha_book_dev
```

The smoke file reports table counts and orphan-record counts; it is a manual diagnostic, not an assertion-based test runner. Review that every orphan count and `invalid_hostel_elevation_designs` is zero. To qualify a schema change for release, follow [the migration rules](migrations/README.md) and test both a clean database and an upgrade from the previous schema version. No automated MySQL migration test runner is currently included.
