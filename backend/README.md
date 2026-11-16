# Hostel Katha Book backend

Spring Boot REST API organized as a three-tier application:

- **Presentation:** REST controllers and request/response DTOs in `api/`.
- **Business:** transactional services, validation rules, authentication, and authorization in `application/` and `security/`.
- **Persistence:** JPA entities and Spring Data repositories in `domain/` and `persistence/`.

## Requirements

- JDK 21 or newer (the project targets Java 21; the local Java 22 installation is compatible).
- Apache Maven 3.6.3 or newer.
- MySQL 8 and the Flyway CLI used by `database/flyway.cmd`.

## Local setup

1. Apply database migrations from the repository root. V13 adds storage for one-time password-reset tokens; V14 persists each hostel's building elevation selection:

   ```powershell
   $env:FLYWAY_USER = "your-migration-user"
   $env:FLYWAY_PASSWORD = "your-migration-password"
   .\database\flyway.cmd info
   .\database\flyway.cmd migrate
   ```

2. Spring Boot does not load `.env` files automatically. Copy the example values into a private secret store or set them in PowerShell. To generate a JWT key containing 32 random bytes:

   ```powershell
   $bytes = New-Object byte[] 32
   $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
   $rng.GetBytes($bytes)
   [Convert]::ToBase64String($bytes)
   $rng.Dispose()
   ```

   Copy the generated value, then set the environment variables in the same PowerShell window where you start the app:

   ```powershell
   $env:DB_USERNAME = "your-runtime-user"
   $env:DB_PASSWORD = "your-runtime-password"
   $env:APP_JWT_SECRET_BASE64 = "paste-the-generated-base64-value"
   $env:APP_CORS_ALLOWED_ORIGINS = "http://localhost:5173,http://localhost:4173"
   ```

   Use a runtime database account with only the privileges needed by the application. Do not use the Flyway account or MySQL `root` for normal API requests.

3. From the `backend/` directory, run the application:

   ```powershell
   mvn spring-boot:run
   ```

   Maven must be installed and on `PATH`.

4. Optional development sample data:

   - On a fresh database, create the owner account first, then run `database/seed/development_seed.sql` once. It attaches sample rows to `vivek.kumar@example.com`; change `@seed_owner_email` in the SQL if you registered a different email.
   - If you loaded the earlier seed already, create a new owner account and review `database/seed/reassign_legacy_demo_owner.sql`. Set the registered email and run it once to attach only the original sample hostels and hostellers to that account. Do not rerun the original seed on an already populated database.
   - To add five years of annual turnover and recent categorized expenses for existing hostels in the local development database, run `database/seed/add_overview_sample_data.sql` after V12 succeeds. It is idempotent and preserves already-saved turnover.

Flyway is disabled in the application. Database changes remain managed by the repository migrations and the DevOps pipeline. Hibernate checks that the applied schema matches the entity mappings; it does not create or change tables.

Password reset emails require SMTP configuration through `MAIL_HOST`, `MAIL_PORT`, `MAIL_USERNAME`, `MAIL_PASSWORD`, `MAIL_SMTP_AUTH`, `MAIL_SMTP_STARTTLS`, and `MAIL_FROM`. The reset link uses `APP_FRONTEND_URL`. For local development, a local SMTP catcher such as Mailpit can listen on `localhost:1025`; production must use a configured mail provider.

## API outline

All endpoints are under `/api/v1`. Signup, login, and password-reset request/confirmation endpoints are public. Other endpoints require `Authorization: Bearer <access-token>`.

| Method | Route | Purpose |
| --- | --- | --- |
| POST | `/auth/signup` | Create an owner account and issue a token |
| POST | `/auth/login` | Verify email/password and issue a token |
| GET | `/auth/me` | Read the authenticated owner's profile |
| PUT, DELETE | `/auth/me` | Update or delete the authenticated owner's account |
| POST | `/auth/password/forgot`, `/auth/password/reset` | Request or confirm a password reset |
| POST | `/onboarding/initial-setup` | Create initial hostels, floors/rooms/beds, hostellers, and admissions |
| GET, POST | `/hostels` | List or create only the current owner's hostels |
| GET, PUT, DELETE | `/hostels/{hostelId}` | Read, update, or delete an owned hostel |
| GET | `/hostels/{hostelId}/occupancy` | Room and bed occupancy counts |
| POST | `/hostels/import/preview` | Read and preview a room schedule spreadsheet or register photo |
| GET, POST | `/hostels/{hostelId}/rooms` | List or create rooms |
| GET, PUT, DELETE | `/hostels/{hostelId}/rooms/{roomId}` | Read, update, or delete an owned room |
| GET, POST | `/hostels/{hostelId}/rooms/{roomId}/beds` | List or add beds |
| GET, PUT, DELETE | `/hostels/{hostelId}/beds/{bedId}` | Read, update, or delete an owned bed |
| GET, POST | `/hostellers` | List or add owner-scoped hostellers |
| GET, PUT, DELETE | `/hostellers/{hostellerId}` | Read, update, or delete an owned hosteller |
| GET, POST | `/hostels/{hostelId}/admissions` | List or admit a hosteller to a bed |
| GET | `/hostels/{hostelId}/admissions/{admissionId}` | Read an owned admission |
| PUT | `/hostels/{hostelId}/admissions/{admissionId}/status` | Apply a valid admission lifecycle transition |
| POST | `/hostels/{hostelId}/admissions/{admissionId}/checkout` | Check a hosteller out |
| GET, POST | `/hostels/{hostelId}/admissions/{admissionId}/billing-cycles` | Inspect or issue monthly charges |
| GET, POST | `/hostels/{hostelId}/admissions/{admissionId}/billing-cycles/{cycleId}/payments` | Read receipts or record a payment |
| GET, POST | `/hostels/{hostelId}/expenses` | List dated expenses or record a new one |
| PUT, DELETE | `/hostels/{hostelId}/expenses/{expenseId}` | Correct or remove an owned expense record |
| GET | `/hostels/{hostelId}/financial-summary` | Income, expenses, outstanding balance, recurring costs |
| GET, PUT | `/hostels/{hostelId}/historical-turnover` and `/{year}` | Read or save past-year turnover |
| GET | `/hostels/{hostelId}/benchmark` | Compare portfolio results with eligible city peers |
| POST | `/hostellers/import/preview`, `/hostellers/import/confirm` | Preview and confirm hosteller spreadsheet/photo imports |

Import formats and review requirements are documented in [`HOSTELLER_IMPORT.md`](HOSTELLER_IMPORT.md) and [`HOSTEL_STRUCTURE_IMPORT.md`](HOSTEL_STRUCTURE_IMPORT.md).

Date filters on expenses and the financial summary use `?from=YYYY-MM-DD&to=YYYY-MM-DD`. If omitted, the API uses the current calendar month through today. Validation and business-rule errors use RFC 9457 problem responses with a stable `code` property.

### Signup example

```json
{
  "fullName": "Ananya Rao",
  "email": "ananya@example.com",
  "phone": "+919876500001",
  "password": "a-long-unique-password"
}
```

The response contains `accessToken`, `tokenType`, `expiresInSeconds`, and the public owner profile. It never returns the password hash.

The API does not accept an owner ID from request bodies. Ownership is derived from the verified token and checked in persistence queries.

## Finance behavior

- Issuing a billing cycle snapshots the admission's monthly fee for the selected month. A unique key prevents duplicate cycles for the same admission and month.
- A receipt cannot exceed the outstanding amount on its billing cycle. The cycle and admission payment summaries are recalculated in the same transaction.
- Historical payments are stored as immutable receipt rows. Expenses are separate dated rows and are attributed to a hostel.
- The existing monthly food and room expense fields remain recurring cost estimates; they are reported separately from dated expense entries.

## Migration note

V9 backfills a hosteller's `owner_id` only when their existing admissions resolve to exactly one owner. Rows that cannot be assigned unambiguously remain unowned and are intentionally not visible through owner APIs; review and assign them before using those records. Review the migration against a backup before applying it to any non-development database.

## Test coverage

Run the suite from the repository root:

```powershell
mvn -f backend/pom.xml test
```

The Maven test suite uses an isolated H2 database. It currently contains repository tests, hostel service tests, controller tests, and `FinancialFlowIntegrationTest`, which exercises signup, authenticated hostel updates, expense and historical-turnover persistence, the financial-summary response, and owner isolation through HTTP. It does not yet test either import preview/confirmation flow, OCR, or the MySQL migrations. H2 tests do not replace validating migrations against MySQL 8.
