-- Flyway migration V7
-- Prevents a bed or hosteller from having more than one ACTIVE admission.
-- Historical, VACATING, COMPLETED, and CANCELLED admissions remain allowed.
--
-- Nullable helper columns are used instead of generated columns for compatibility
-- with both MySQL 8 and MariaDB installations.

ALTER TABLE admissions
    ADD COLUMN active_bed_id BIGINT UNSIGNED NULL,
    ADD COLUMN active_hosteller_id BIGINT UNSIGNED NULL,
    ADD UNIQUE KEY uk_admissions_one_active_bed (active_bed_id),
    ADD UNIQUE KEY uk_admissions_one_active_hosteller (active_hosteller_id);

UPDATE admissions
SET active_bed_id = CASE WHEN admission_status = 'ACTIVE' THEN bed_id ELSE NULL END,
    active_hosteller_id = CASE WHEN admission_status = 'ACTIVE' THEN hosteller_id ELSE NULL END;

CREATE TRIGGER trg_admissions_before_insert_active_keys
BEFORE INSERT ON admissions
FOR EACH ROW
SET NEW.active_bed_id = CASE WHEN NEW.admission_status = 'ACTIVE' THEN NEW.bed_id ELSE NULL END,
    NEW.active_hosteller_id = CASE WHEN NEW.admission_status = 'ACTIVE' THEN NEW.hosteller_id ELSE NULL END;

CREATE TRIGGER trg_admissions_before_update_active_keys
BEFORE UPDATE ON admissions
FOR EACH ROW
SET NEW.active_bed_id = CASE WHEN NEW.admission_status = 'ACTIVE' THEN NEW.bed_id ELSE NULL END,
    NEW.active_hosteller_id = CASE WHEN NEW.admission_status = 'ACTIVE' THEN NEW.hosteller_id ELSE NULL END;
