# Database operations

The DevOps pipeline should perform these steps:

1. Validate migration naming and SQL syntax.
2. Start a disposable MySQL 8.0 instance.
3. Apply all migrations from `migrations/` in order.
4. Run `tests/smoke_test.sql` and database-specific integrity checks.
5. Back up the target environment before production changes.
6. Apply migrations using a least-privilege migration account.
7. Record the migration version and release identifier.

Use separate database credentials for migration and application runtime. Store both in the platform secret manager. The frontend must never receive database credentials.
