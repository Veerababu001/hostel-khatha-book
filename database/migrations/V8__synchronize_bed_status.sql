-- Flyway migration V8
-- Keeps bed status synchronized with the admission lifecycle.
-- ACTIVE admissions occupy a bed; VACATING admissions mark it VACATING_SOON.
-- Completed or cancelled admissions make their assigned bed AVAILABLE.

CREATE TRIGGER trg_admissions_after_insert
AFTER INSERT ON admissions
FOR EACH ROW
UPDATE beds
SET bed_status = CASE
    WHEN NEW.admission_status = 'ACTIVE' THEN 'OCCUPIED'
    WHEN NEW.admission_status = 'VACATING' THEN 'VACATING_SOON'
    ELSE bed_status
END
WHERE bed_id = NEW.bed_id;

CREATE TRIGGER trg_admissions_after_update
AFTER UPDATE ON admissions
FOR EACH ROW
UPDATE beds b
SET b.bed_status = CASE
    WHEN b.bed_id = NEW.bed_id AND NEW.admission_status = 'ACTIVE' THEN 'OCCUPIED'
    WHEN b.bed_id = NEW.bed_id AND NEW.admission_status = 'VACATING' THEN 'VACATING_SOON'
    WHEN b.bed_id = NEW.bed_id THEN 'AVAILABLE'
    WHEN b.bed_id = OLD.bed_id AND OLD.bed_id <> NEW.bed_id THEN 'AVAILABLE'
    ELSE b.bed_status
END
WHERE b.bed_id IN (OLD.bed_id, NEW.bed_id);

CREATE TRIGGER trg_admissions_after_delete
AFTER DELETE ON admissions
FOR EACH ROW
UPDATE beds b
SET b.bed_status = 'AVAILABLE'
WHERE b.bed_id = OLD.bed_id;
