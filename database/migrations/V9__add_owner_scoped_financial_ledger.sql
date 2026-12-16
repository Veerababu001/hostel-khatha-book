-- Owner scoping and financial ledgers required by the backend business layer.

ALTER TABLE hostellers
    ADD COLUMN owner_id BIGINT UNSIGNED NULL AFTER hosteller_id,
    ADD KEY idx_hostellers_owner_id (owner_id),
    ADD CONSTRAINT fk_hostellers_owner FOREIGN KEY (owner_id) REFERENCES owners (owner_id)
        ON UPDATE CASCADE ON DELETE RESTRICT;

-- Safely assign legacy residents only when all of their admissions belong to one owner.
UPDATE hostellers h
JOIN (
    SELECT a.hosteller_id, MIN(hs.owner_id) AS owner_id
    FROM admissions a
    JOIN beds b ON b.bed_id = a.bed_id
    JOIN rooms r ON r.room_id = b.room_id
    JOIN hostels hs ON hs.hostel_id = r.hostel_id
    GROUP BY a.hosteller_id
    HAVING COUNT(DISTINCT hs.owner_id) = 1
) assigned ON assigned.hosteller_id = h.hosteller_id
SET h.owner_id = assigned.owner_id
WHERE h.owner_id IS NULL;

CREATE TABLE billing_cycles (
    billing_cycle_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    admission_id BIGINT UNSIGNED NOT NULL,
    billing_period DATE NOT NULL,
    due_date DATE NOT NULL,
    amount DECIMAL(12, 2) NOT NULL,
    amount_paid DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    billing_status ENUM('PENDING', 'PARTIALLY_PAID', 'PAID', 'OVERDUE') NOT NULL DEFAULT 'PENDING',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (billing_cycle_id),
    UNIQUE KEY uk_billing_cycle_admission_period (admission_id, billing_period),
    KEY idx_billing_cycles_due_date (due_date, billing_status),
    CONSTRAINT fk_billing_cycles_admission FOREIGN KEY (admission_id) REFERENCES admissions (admission_id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT chk_billing_cycles_money CHECK (amount > 0 AND amount_paid >= 0 AND amount_paid <= amount)
) ENGINE=InnoDB;

-- Preserve balances already tracked on admissions as opening billing-cycle balances.
INSERT INTO billing_cycles (admission_id, billing_period, due_date, amount, amount_paid, billing_status)
SELECT
    a.admission_id,
    DATE_SUB(COALESCE(a.next_due_date, a.joining_date), INTERVAL (DAYOFMONTH(COALESCE(a.next_due_date, a.joining_date)) - 1) DAY),
    COALESCE(a.next_due_date, a.joining_date),
    a.outstanding_due,
    0.00,
    CASE
        WHEN COALESCE(a.next_due_date, a.joining_date) < CURRENT_DATE THEN 'OVERDUE'
        ELSE 'PENDING'
    END
FROM admissions a
WHERE a.outstanding_due > 0.00;

CREATE TABLE payments (
    payment_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    billing_cycle_id BIGINT UNSIGNED NOT NULL,
    amount DECIMAL(12, 2) NOT NULL,
    payment_date DATE NOT NULL,
    payment_method ENUM('CASH', 'UPI', 'BANK_TRANSFER', 'CARD', 'OTHER') NOT NULL,
    reference_number VARCHAR(120) NULL,
    notes VARCHAR(500) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (payment_id),
    KEY idx_payments_cycle_date (billing_cycle_id, payment_date),
    CONSTRAINT fk_payments_billing_cycle FOREIGN KEY (billing_cycle_id) REFERENCES billing_cycles (billing_cycle_id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT chk_payments_amount CHECK (amount > 0.00)
) ENGINE=InnoDB;

CREATE TABLE expenses (
    expense_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    hostel_id BIGINT UNSIGNED NOT NULL,
    category VARCHAR(50) NOT NULL,
    description VARCHAR(255) NOT NULL,
    amount DECIMAL(12, 2) NOT NULL,
    expense_date DATE NOT NULL,
    reference_number VARCHAR(120) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (expense_id),
    KEY idx_expenses_hostel_date (hostel_id, expense_date),
    CONSTRAINT fk_expenses_hostel FOREIGN KEY (hostel_id) REFERENCES hostels (hostel_id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT chk_expenses_amount CHECK (amount > 0.00)
) ENGINE=InnoDB;
