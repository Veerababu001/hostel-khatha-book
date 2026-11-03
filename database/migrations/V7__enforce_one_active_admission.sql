-- Flyway migration V7
-- Prevents a bed or hosteller from having more than one ACTIVE admission.
-- Historical, VACATING, COMPLETED, and CANCELLED admissions remain allowed.

ALTER TABLE admissions
    ADD COLUMN active_bed_id BIGINT UNSIGNED
        GENERATED ALWAYS AS (
            CASE WHEN admission_status = 'ACTIVE' THEN bed_id ELSE NULL END
        ) STORED,
    ADD COLUMN active_hosteller_id BIGINT UNSIGNED
        GENERATED ALWAYS AS (
            CASE WHEN admission_status = 'ACTIVE' THEN hosteller_id ELSE NULL END
        ) STORED,
    ADD UNIQUE KEY uk_admissions_one_active_bed (active_bed_id),
    ADD UNIQUE KEY uk_admissions_one_active_hosteller (active_hosteller_id);
