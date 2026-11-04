# Hostel Katha Book entity relationship diagram

The diagram below reflects the relationships implemented by migrations `V1` through `V5`.

```mermaid
erDiagram
    owners ||--o{ hostels : owns
    hostels ||--o{ rooms : contains
    rooms ||--o{ beds : contains
    hostellers ||--o{ admissions : has
    beds ||--o{ admissions : assigned_to

    owners {
        BIGINT owner_id PK
        VARCHAR full_name
        VARCHAR email UK
        VARCHAR phone UK
        ENUM status
    }
    hostels {
        BIGINT hostel_id PK
        BIGINT owner_id FK
        VARCHAR hostel_name
        VARCHAR location
        ENUM status
    }
    rooms {
        BIGINT room_id PK
        BIGINT hostel_id FK
        SMALLINT floor_number
        VARCHAR room_number
        ENUM room_type
        ENUM status
    }
    beds {
        BIGINT bed_id PK
        BIGINT room_id FK
        VARCHAR bed_number
        ENUM bed_status
    }
    hostellers {
        BIGINT hosteller_id PK
        VARCHAR full_name
        VARCHAR phone
        VARCHAR email
        ENUM status
    }
    admissions {
        BIGINT admission_id PK
        BIGINT hosteller_id FK
        BIGINT bed_id FK
        ENUM admission_status
        DATE joining_date
        DECIMAL monthly_fee
        DECIMAL outstanding_due
    }
```

`admissions` is the association between a hosteller and a bed. Historical admissions are retained, while `admission_status` identifies the current lifecycle state.

## Active admission rules

Migration `V7__enforce_one_active_admission.sql` enforces these business rules:

- A bed can have at most one `ACTIVE` admission.
- A hosteller can have at most one `ACTIVE` admission.
- Historical `VACATING`, `COMPLETED`, and `CANCELLED` admissions are allowed.

Migration `V8__synchronize_bed_status.sql` updates the related bed automatically when an admission is inserted, updated, or deleted.

The enforcement uses nullable helper columns and unique indexes. The V7 triggers maintain those helper columns. In MySQL and MariaDB, multiple `NULL` values are allowed in a unique index, so non-active historical rows do not conflict with one another.
