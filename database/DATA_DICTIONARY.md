# Database layer reference

This reference describes the schema built by migrations `V1` through `V14`. The migration SQL is authoritative; Java mappings live in `backend/src/main/java/com/hostelkathabook/backend/domain/`.

## Data ownership and relationships

- An owner has hostels and may manage hostellers.
- A hostel contains rooms; a room contains beds.
- An admission links one hosteller to one bed and retains the stay and fee history.
- Billing cycles belong to admissions. Payment rows are receipts for a billing cycle.
- Expenses belong to a hostel.
- Historical turnover is recorded per hostel and year.
- Password reset tokens belong to an owner; only their hashes are stored.
- Admission ownership is derived through `admissions.bed_id -> beds.room_id -> rooms.hostel_id -> hostels.owner_id`. Hosteller ownership is stored separately in `hostellers.owner_id`.

See [ERD.md](ERD.md) for the relationship diagram. `hostellers.owner_id` is nullable to preserve legacy rows that V9 could not assign unambiguously.

## Tables

Types below are MySQL types. `NULL` means the column is nullable. Unless noted, primary keys are `BIGINT UNSIGNED AUTO_INCREMENT`.

### `owners` — owner accounts

| Column | Type | Null/default | Meaning or rule |
| --- | --- | --- | --- |
| `owner_id` | `BIGINT UNSIGNED` | No | Primary key. |
| `full_name` | `VARCHAR(120)` | No | Owner's display name. |
| `email` | `VARCHAR(160)` | No | Globally unique. |
| `phone` | `VARCHAR(20)` | No | Globally unique. |
| `password_hash` | `VARCHAR(255)` | Yes | BCrypt hash written by signup; nullable for legacy/imported rows. |
| `status` | `ENUM('ACTIVE','INACTIVE')` | No, `ACTIVE` | Account status. |
| `created_at`, `updated_at` | `TIMESTAMP` | No, current timestamp | `updated_at` refreshes on update. |

### `historical_turnovers` — yearly turnover entered by the owner

| Column | Type | Null/default | Meaning or rule |
| --- | --- | --- | --- |
| `historical_turnover_id` | `BIGINT UNSIGNED` | No | Primary key. |
| `hostel_id` | `BIGINT UNSIGNED` | No | FK to `hostels`; annual records belong to one hostel. |
| `turnover_year` | `SMALLINT UNSIGNED` | No | One record per hostel and year; V12 requires year >= 2010. |
| `amount` | `DECIMAL(12,2)` | No | Historical turnover; V12 requires a non-negative amount. |
| `created_at`, `updated_at` | `TIMESTAMP` | No, current timestamp | `updated_at` refreshes on update. |

### `password_reset_tokens` — one-time password reset credentials

| Column | Type | Null/default | Meaning or rule |
| --- | --- | --- | --- |
| `password_reset_token_id` | `BIGINT UNSIGNED` | No | Primary key. |
| `owner_id` | `BIGINT UNSIGNED` | No | FK to `owners`; tokens are removed when their owner is deleted. |
| `token_hash` | `VARCHAR(64)` | No | Unique hash; raw reset tokens are not stored. |
| `created_at`, `expires_at` | `TIMESTAMP(6)` | No | Creation time and expiration time. |
| `used_at` | `TIMESTAMP(6)` | Yes | Set after token use; tokens are single-use. |

### `hostels` — owner-managed properties

| Column | Type | Null/default | Meaning or rule |
| --- | --- | --- | --- |
| `hostel_id` | `BIGINT UNSIGNED` | No | Primary key. |
| `owner_id` | `BIGINT UNSIGNED` | No | FK to `owners`; owner deletion is restricted. |
| `hostel_name` | `VARCHAR(150)` | No | Property name. |
| `location` | `VARCHAR(255)` | No | Required location label. |
| `address_line`, `address_line_2`, `city`, `pincode`, `state`, `country`, `location_url`, `image_url` | `VARCHAR(255)`, `VARCHAR(255)`, `VARCHAR(100)`, `VARCHAR(20)`, `VARCHAR(100)`, `VARCHAR(100)`, `VARCHAR(500)`, `VARCHAR(500)` | Yes | Optional address and location details; added across V2 and V11. |
| `elevation_design` | `VARCHAR(30)` | No, `courtyard` | Selected building design (`courtyard`, `brick`, or `modern`), added in V14. |
| `monthly_food_expense` | `DECIMAL(12,2)` | No, `0.00` | Recurring monthly estimate; database check requires non-negative. |
| `status` | `ENUM('ACTIVE','INACTIVE')` | No, `ACTIVE` | Property status. |
| `created_at`, `updated_at` | `TIMESTAMP` | No, current timestamp | `updated_at` refreshes on update. |

### `rooms` — rooms within a hostel

| Column | Type | Null/default | Meaning or rule |
| --- | --- | --- | --- |
| `room_id` | `BIGINT UNSIGNED` | No | Primary key. |
| `hostel_id` | `BIGINT UNSIGNED` | No | FK to `hostels`; deleting a hostel cascades to rooms. |
| `floor_number` | `SMALLINT UNSIGNED` | No, `0` or greater | Floor index. |
| `floor_name` | `VARCHAR(80)` | No | Floor label. |
| `room_number` | `VARCHAR(20)` | No | Unique within a hostel. |
| `room_type` | `ENUM('SINGLE','DOUBLE','DORMITORY','MIXED','FEMALE','MALE','OTHER')` | No, `DORMITORY` | Room classification. |
| `monthly_room_expense` | `DECIMAL(12,2)` | No, `0.00` | Recurring monthly estimate; database check requires non-negative. |
| `layout_x`, `layout_y`, `layout_width`, `layout_height` | `DECIMAL(6,2)` | Yes | Optional floor-plan coordinates and dimensions. |
| `status` | `ENUM('ACTIVE','INACTIVE','UNDER_MAINTENANCE')` | No, `ACTIVE` | Room availability state. |
| `created_at`, `updated_at` | `TIMESTAMP` | No, current timestamp | `updated_at` refreshes on update. |

### `beds` — assignable spaces within a room

| Column | Type | Null/default | Meaning or rule |
| --- | --- | --- | --- |
| `bed_id` | `BIGINT UNSIGNED` | No | Primary key. |
| `room_id` | `BIGINT UNSIGNED` | No | FK to `rooms`; deleting a room cascades to beds. |
| `bed_number` | `VARCHAR(20)` | No | Unique within a room. |
| `bed_status` | `ENUM('AVAILABLE','OCCUPIED','VACATING_SOON','PAYMENT_OVERDUE','UNDER_MAINTENANCE')` | No, `AVAILABLE` | Operational occupancy/status field. V8 admission triggers can change it. |
| `notes` | `VARCHAR(500)` | Yes | Optional notes. |
| `created_at`, `updated_at` | `TIMESTAMP` | No, current timestamp | `updated_at` refreshes on update. |

### `hostellers` — people who may be admitted

| Column | Type | Null/default | Meaning or rule |
| --- | --- | --- | --- |
| `hosteller_id` | `BIGINT UNSIGNED` | No | Primary key. |
| `owner_id` | `BIGINT UNSIGNED` | Yes | V9 FK to `owners`; nullable for unresolved legacy data. |
| `full_name` | `VARCHAR(120)` | No | Hosteller's name. |
| `phone` | `VARCHAR(20)` | No | Indexed; backend checks uniqueness within an owner, but the database does not enforce uniqueness. |
| `email` | `VARCHAR(160)` | Yes | Optional; not unique. |
| `profile_image_url` | `VARCHAR(500)` | Yes | Optional profile image. |
| `emergency_contact_name` | `VARCHAR(120)` | Yes | Optional emergency contact. |
| `emergency_contact_phone` | `VARCHAR(20)` | Yes | Optional emergency contact number. |
| `identity_document_type` | `VARCHAR(50)` | Yes | Optional identity document type. |
| `identity_document_number` | `VARCHAR(100)` | Yes | Optional identity document number; not unique. |
| `status` | `ENUM('ACTIVE','INACTIVE')` | No, `ACTIVE` | Hosteller status. |
| `created_at`, `updated_at` | `TIMESTAMP` | No, current timestamp | `updated_at` refreshes on update. |

### `admissions` — hosteller stays and bed assignments

| Column | Type | Null/default | Meaning or rule |
| --- | --- | --- | --- |
| `admission_id` | `BIGINT UNSIGNED` | No | Primary key. |
| `hosteller_id` | `BIGINT UNSIGNED` | No | FK to `hostellers`; deletion is restricted. |
| `bed_id` | `BIGINT UNSIGNED` | No | FK to `beds`; deletion is restricted. |
| `admission_status` | `ENUM('ACTIVE','VACATING','COMPLETED','CANCELLED')` | No, `ACTIVE` | Stay lifecycle. Allowed transitions are enforced by the backend. |
| `joining_date` | `DATE` | No | Stay start date. |
| `expected_vacating_date`, `actual_vacating_date` | `DATE` | Yes | If set, database checks require each date to be on or after joining. |
| `monthly_fee` | `DECIMAL(12,2)` | No | Monthly charge; database check requires non-negative. |
| `advance_amount` | `DECIMAL(12,2)` | No, `0.00` | Database check requires non-negative. |
| `outstanding_due` | `DECIMAL(12,2)` | No, `0.00` | Persisted admission-level balance summary, recalculated by backend billing code. |
| `next_due_date` | `DATE` | Yes | Next due date; backend requires it not precede joining date on admission creation. |
| `payment_status` | `ENUM('PAID','PENDING','OVERDUE','PARTIALLY_PAID')` | No, `PENDING` | Persisted summary recalculated by backend billing code. |
| `notes` | `VARCHAR(500)` | Yes | Optional notes. |
| `active_bed_id`, `active_hosteller_id` | `BIGINT UNSIGNED` | Yes | V7 helper columns. Triggers populate them only for `ACTIVE` admissions; separate unique indexes enforce one active admission per bed and per hosteller. |
| `created_at`, `updated_at` | `TIMESTAMP` | No, current timestamp | `updated_at` refreshes on update. |

### `billing_cycles` — monthly charges

| Column | Type | Null/default | Meaning or rule |
| --- | --- | --- | --- |
| `billing_cycle_id` | `BIGINT UNSIGNED` | No | Primary key. |
| `admission_id` | `BIGINT UNSIGNED` | No | FK to `admissions`; deletion is restricted. |
| `billing_period` | `DATE` | No | Backend requires the first day of the month; unique per admission. |
| `due_date` | `DATE` | No | Backend requires it on or after the billing period. |
| `amount` | `DECIMAL(12,2)` | No | Must be greater than zero. |
| `amount_paid` | `DECIMAL(12,2)` | No, `0.00` | Must be between zero and `amount`; backend updates it with receipts. |
| `billing_status` | `ENUM('PENDING','PARTIALLY_PAID','PAID','OVERDUE')` | No, `PENDING` | Recalculated by backend when billing data is read or changed. |
| `created_at`, `updated_at` | `TIMESTAMP` | No, current timestamp | `updated_at` refreshes on update. |

### `payments` — payment receipts

| Column | Type | Null/default | Meaning or rule |
| --- | --- | --- | --- |
| `payment_id` | `BIGINT UNSIGNED` | No | Primary key. |
| `billing_cycle_id` | `BIGINT UNSIGNED` | No | FK to `billing_cycles`; deletion is restricted. |
| `amount` | `DECIMAL(12,2)` | No | Must be greater than zero. The backend also prevents a receipt exceeding the cycle's remaining balance. |
| `payment_date` | `DATE` | No | Backend requires it on or after the billing period. |
| `payment_method` | `ENUM('CASH','UPI','BANK_TRANSFER','CARD','OTHER')` | No | Recorded payment method. |
| `reference_number` | `VARCHAR(120)` | Yes | Optional transaction reference. |
| `notes` | `VARCHAR(500)` | Yes | Optional notes. |
| `created_at` | `TIMESTAMP` | No, current timestamp | Receipt creation time. |

### `expenses` — dated hostel expenses

| Column | Type | Null/default | Meaning or rule |
| --- | --- | --- | --- |
| `expense_id` | `BIGINT UNSIGNED` | No | Primary key. |
| `hostel_id` | `BIGINT UNSIGNED` | No | FK to `hostels`; deletion is restricted. |
| `category` | `VARCHAR(50)` | No | Expense category. |
| `description` | `VARCHAR(255)` | No | Expense description. |
| `amount` | `DECIMAL(12,2)` | No | Must be greater than zero. |
| `expense_date` | `DATE` | No | Date attributed to the expense. |
| `reference_number` | `VARCHAR(120)` | Yes | Optional reference. |
| `created_at`, `updated_at` | `TIMESTAMP` | No, current timestamp | `updated_at` refreshes on update. |

## Views and triggers

| Object | Defined in | Behavior |
| --- | --- | --- |
| `v_room_occupancy` | V6 | Aggregates bed counts by room. `OCCUPIED`, `VACATING_SOON`, and `PAYMENT_OVERDUE` count as occupied; maintenance and available beds do not. |
| `v_hostel_financial_summary` | V6 | Uses `admissions.monthly_fee` and `admissions.outstanding_due`, plus recurring food and room estimates. It does not read V9 billing cycles, receipts, or dated expenses. |
| V7 `BEFORE INSERT/UPDATE` admission triggers | V7 | Set nullable active helper keys used by the unique indexes. |
| V8 `AFTER INSERT/UPDATE/DELETE` admission triggers | V8 | Change bed status based on the affected admission lifecycle. See the review findings below for edge cases. |

## Enforcement map

| Rule | Current enforcement |
| --- | --- |
| Valid references between related rows | Foreign keys. Parent deletes cascade from hostels to rooms and rooms to beds; other listed references restrict parent deletion. |
| Unique owner email/phone; room number within hostel; bed number within room; billing period per admission | Database unique indexes. |
| No more than one active admission per bed or hosteller | V7 helper columns, triggers, and unique indexes; backend also checks before insert. |
| Money is non-negative/positive and admission vacating dates are not before joining | Database `CHECK` constraints. |
| Owner-scoped reads and writes | Backend service/repository queries. MySQL schema has no row-level security policy. |
| Admission ownership, valid lifecycle transitions, per-owner hosteller phone uniqueness, billing-period month shape, receipt cap, and ledger summary recalculation | Backend business logic; not fully enforced for direct SQL writes. |
| Bed status after admission changes | V8 triggers, with backend billing recalculation also setting overdue status. |

## Review findings and gaps

These are concrete review points from the current migrations and backend. They identify where policy or database changes may be needed; this document does not change schema behavior.

1. **Tenant isolation is application-enforced.** Tables and views in [V6](migrations/V6__create_dashboard_views.sql) have no row-level owner filter. A SQL client using an account with broad table access can read or change multiple owners' data. Confirm the database privilege model and whether stronger database-side isolation is required.
2. **The database does not ensure a hosteller and assigned bed have the same owner.** Their foreign keys validate each row independently. [Backend admission creation](../backend/src/main/java/com/hostelkathabook/backend/application/AdmissionService.java) checks both against the authenticated owner, but a direct SQL insert can create a cross-owner admission.
3. **Legacy hostellers can remain unowned.** [V9](migrations/V9__add_owner_scoped_financial_ledger.sql) leaves `owner_id` `NULL` for records with no admissions or admissions across multiple owners. Those rows are invisible to owner-scoped backend queries until reviewed and assigned.
4. **V8 can produce a stale or misleading bed status.** [The V8 triggers](migrations/V8__synchronize_bed_status.sql) set a bed to `AVAILABLE` when a historical admission is updated or deleted, even if another active admission uses that bed. The triggers also write lifecycle-derived states without preserving manual `UNDER_MAINTENANCE` or billing-derived `PAYMENT_OVERDUE` states. Decide which status is authoritative and whether trigger logic should consider all admissions and operational overrides.
5. **Receipt totals are not enforced against the receipt rows by the database.** [Backend billing code](../backend/src/main/java/com/hostelkathabook/backend/application/BillingService.java) updates `billing_cycles.amount_paid` and admission summary fields in its transaction. A direct SQL insert can leave those totals out of sync or make the sum of payments exceed a cycle's amount; the database checks each payment amount but not the aggregate.
6. **Several API rules are absent from schema constraints.** Examples include `billing_period` being the first of the month, valid admission status transitions, `next_due_date >= joining_date`, and unique hosteller phone per owner. Direct SQL writes and concurrent requests can bypass service-only checks; decide which invariants need database constraints or concurrency protection.
7. **The V6 financial view is not the V9 ledger summary.** `v_hostel_financial_summary` reports legacy admission fields and recurring estimates; it excludes payment receipts and dated expenses. The current [API summary](../backend/src/main/java/com/hostelkathabook/backend/application/ExpenseService.java) queries V9 ledger tables. Name or document the view as legacy, or plan a view migration if database consumers rely on it.
8. **Migration verification is mostly procedural.** [The smoke script](tests/smoke_test.sql) contains read-only row-count and orphan checks. The repository does not include an automated migration test that applies the full chain to an empty MySQL instance and upgrades a populated previous-version instance, although the [migration rules](migrations/README.md) call for both.

## Database smoke checks

After applying migrations to a disposable or staging database, run [tests/smoke_test.sql](tests/smoke_test.sql) with a read-only account. It reports core table counts and orphan-reference counts. It does not validate owner consistency, ledger totals, trigger edge cases, or migration rollback/replay behavior.
