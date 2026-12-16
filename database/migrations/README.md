# Migration rules

1. Use Flyway naming: `V<version>__<description>.sql`.
2. Never edit a migration after it has been applied to a shared environment.
3. Add schema changes as a new migration, including `ALTER TABLE` changes.
4. Keep migrations ordered and deterministic.
5. Test every migration against an empty MySQL 8.0 database and a database containing the previous version.
6. Views, routines, and triggers should be created in their own migrations when they are approved for production use.
7. Do not include passwords, secrets, or production data in migrations.

The current baseline is split by business responsibility:

- `V1__create_owners.sql`
- `V2__create_hostels.sql`
- `V3__create_rooms_and_beds.sql`
- `V4__create_hostellers.sql`
- `V5__create_admissions.sql`
- `V6__create_dashboard_views.sql`
- `V7__enforce_one_active_admission.sql`
- `V8__synchronize_bed_status.sql`
- `V9__add_owner_scoped_financial_ledger.sql`
- `V10__enforce_owner_scoped_hosteller_phone.sql`
- `V11__add_hostel_address_details.sql`
- `V12__add_historical_turnover.sql`
- `V13__create_password_reset_tokens.sql`
- `V14__persist_hostel_elevation_design.sql`

Future changes must start at `V15`.
