-- Flyway migration V5
-- Creates hosteller bed admissions.

CREATE TABLE admissions (
    admission_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    hosteller_id BIGINT UNSIGNED NOT NULL,
    bed_id BIGINT UNSIGNED NOT NULL,
    admission_status ENUM('ACTIVE', 'VACATING', 'COMPLETED', 'CANCELLED') NOT NULL DEFAULT 'ACTIVE',
    joining_date DATE NOT NULL,
    expected_vacating_date DATE NULL,
    actual_vacating_date DATE NULL,
    monthly_fee DECIMAL(12, 2) NOT NULL,
    advance_amount DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    outstanding_due DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    next_due_date DATE NULL,
    payment_status ENUM('PAID', 'PENDING', 'OVERDUE', 'PARTIALLY_PAID') NOT NULL DEFAULT 'PENDING',
    notes VARCHAR(500) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (admission_id),
    KEY idx_admissions_hosteller_id (hosteller_id),
    KEY idx_admissions_bed_status (bed_id, admission_status),
    KEY idx_admissions_payment_status (payment_status, next_due_date),
    CONSTRAINT fk_admissions_hosteller FOREIGN KEY (hosteller_id) REFERENCES hostellers (hosteller_id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_admissions_bed FOREIGN KEY (bed_id) REFERENCES beds (bed_id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT chk_admissions_dates CHECK (
        expected_vacating_date IS NULL OR expected_vacating_date >= joining_date
    ),
    CONSTRAINT chk_admissions_actual_date CHECK (
        actual_vacating_date IS NULL OR actual_vacating_date >= joining_date
    ),
    CONSTRAINT chk_admissions_money CHECK (
        monthly_fee >= 0 AND advance_amount >= 0 AND outstanding_due >= 0
    )
) ENGINE=InnoDB;
