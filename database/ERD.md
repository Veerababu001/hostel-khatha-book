# Hostel Katha Book entity relationship diagram

The diagram below reflects the relationships implemented by migrations `V1` through `V14`.

```mermaid
erDiagram
    owners ||--o{ hostels : owns
    owners o|--o{ hostellers : manages
    hostels ||--o{ rooms : contains
    rooms ||--o{ beds : contains
    hostellers ||--o{ admissions : has
    beds ||--o{ admissions : assigned_to
    admissions ||--o{ billing_cycles : billed_by
    billing_cycles ||--o{ payments : receives
    hostels ||--o{ expenses : records
    hostels ||--o{ historical_turnovers : reports
    owners ||--o{ password_reset_tokens : resets

    owners {
        BIGINT owner_id PK
        VARCHAR full_name "NOT NULL"
        VARCHAR email UK "NOT NULL"
        VARCHAR phone UK "NOT NULL"
        VARCHAR password_hash "NULL"
        ENUM status "ACTIVE/INACTIVE"
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }
    hostels {
        BIGINT hostel_id PK
        BIGINT owner_id FK
        VARCHAR hostel_name
        VARCHAR location
        VARCHAR address_line "NULL"
        VARCHAR address_line_2 "NULL"
        VARCHAR city "NULL"
        VARCHAR pincode "NULL"
        VARCHAR state "NULL"
        VARCHAR country "NULL"
        VARCHAR location_url "NULL"
        VARCHAR image_url "NULL"
        VARCHAR elevation_design
        DECIMAL monthly_food_expense
        ENUM status "ACTIVE/INACTIVE"
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }
    rooms {
        BIGINT room_id PK
        BIGINT hostel_id FK
        SMALLINT floor_number
        VARCHAR floor_name
        VARCHAR room_number
        ENUM room_type
        DECIMAL monthly_room_expense
        DECIMAL layout_x "NULL"
        DECIMAL layout_y "NULL"
        DECIMAL layout_width "NULL"
        DECIMAL layout_height "NULL"
        ENUM status "ACTIVE/INACTIVE/UNDER_MAINTENANCE"
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }
    beds {
        BIGINT bed_id PK
        BIGINT room_id FK
        VARCHAR bed_number
        ENUM bed_status
        VARCHAR notes "NULL"
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }
    hostellers {
        BIGINT hosteller_id PK
        BIGINT owner_id FK "NULL for unresolved legacy rows"
        VARCHAR full_name
        VARCHAR phone
        VARCHAR email "NULL"
        VARCHAR profile_image_url "NULL"
        VARCHAR emergency_contact_name "NULL"
        VARCHAR emergency_contact_phone "NULL"
        VARCHAR identity_document_type "NULL"
        VARCHAR identity_document_number "NULL"
        ENUM status
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }
    admissions {
        BIGINT admission_id PK
        BIGINT hosteller_id FK
        BIGINT bed_id FK
        ENUM admission_status
        DATE joining_date
        DATE expected_vacating_date "NULL"
        DATE actual_vacating_date "NULL"
        DECIMAL monthly_fee
        DECIMAL advance_amount
        DECIMAL outstanding_due
        DATE next_due_date "NULL"
        ENUM payment_status
        VARCHAR notes "NULL"
        BIGINT active_bed_id "NULL; unique helper"
        BIGINT active_hosteller_id "NULL; unique helper"
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }
    billing_cycles {
        BIGINT billing_cycle_id PK
        BIGINT admission_id FK
        DATE billing_period
        DATE due_date
        DECIMAL amount
        DECIMAL amount_paid
        ENUM billing_status
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }
    payments {
        BIGINT payment_id PK
        BIGINT billing_cycle_id FK
        DECIMAL amount
        DATE payment_date
        ENUM payment_method
        VARCHAR reference_number "NULL"
        VARCHAR notes "NULL"
        TIMESTAMP created_at
    }
    expenses {
        BIGINT expense_id PK
        BIGINT hostel_id FK
        VARCHAR category
        VARCHAR description
        DECIMAL amount
        DATE expense_date
        VARCHAR reference_number "NULL"
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }
    historical_turnovers {
        BIGINT historical_turnover_id PK
        BIGINT hostel_id FK
        SMALLINT turnover_year
        DECIMAL amount
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }
    password_reset_tokens {
        BIGINT password_reset_token_id PK
        BIGINT owner_id FK
        VARCHAR token_hash UK
        TIMESTAMP created_at
        TIMESTAMP expires_at
        TIMESTAMP used_at "NULL"
    }
```

`admissions` is the association between a hosteller and a bed. Historical admissions are retained, while `admission_status` identifies the current lifecycle state.

`hostellers.owner_id` is nullable because V9 preserves legacy rows that could not be assigned to exactly one owner. New API-created hostellers are assigned to the authenticated owner.

## Active admission rules

Migration `V7__enforce_one_active_admission.sql` enforces these business rules:

- A bed can have at most one `ACTIVE` admission.
- A hosteller can have at most one `ACTIVE` admission.
- Historical `VACATING`, `COMPLETED`, and `CANCELLED` admissions are allowed.

Migration `V8__synchronize_bed_status.sql` updates the related bed automatically when an admission is inserted, updated, or deleted.

Migration `V9__add_owner_scoped_financial_ledger.sql` adds owner scope to hosteller records and creates monthly billing cycles, payment receipts, and dated hostel expenses. Legacy hostellers are assigned only where their admissions resolve to a single owner.

Migrations V10 and V11 add per-owner hosteller phone uniqueness and hostel address details. V12 adds annual historical turnover by hostel; V13 adds hashed, expiring password-reset tokens; V14 stores a hostel's selected elevation design.

Column definitions, key constraints, view behavior, and database-layer review findings are documented in [DATA_DICTIONARY.md](DATA_DICTIONARY.md). In particular, the V6 financial view reflects the pre-ledger admission summaries, not the V9 payment and expense tables.

The enforcement uses nullable helper columns and unique indexes. The V7 triggers maintain those helper columns. In MySQL and MariaDB, multiple `NULL` values are allowed in a unique index, so non-active historical rows do not conflict with one another.
