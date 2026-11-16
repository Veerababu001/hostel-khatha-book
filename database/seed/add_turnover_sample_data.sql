-- Add sample collected income to an existing development seed.
-- Set the email and hostel name to the account currently used in the app.
-- Development data only. Do not run against production.

USE hostel_katha_book_dev;

SET @seed_owner_email = 'vivek.kumar@example.com';
SET @seed_hostel_name = 'Maple House';
SET @seed_owner_id = (SELECT owner_id FROM owners WHERE email = @seed_owner_email LIMIT 1);
SET @seed_hostel_id = (
    SELECT hostel_id FROM hostels
    WHERE owner_id = @seed_owner_id AND hostel_name = @seed_hostel_name
    LIMIT 1
);
SET @sample_hosteller_phone = '+919876521005';

START TRANSACTION;

INSERT INTO hostellers (owner_id, full_name, phone, email, status)
SELECT @seed_owner_id, 'Samir Rao', @sample_hosteller_phone, 'samir.rao@example.com', 'INACTIVE'
WHERE @seed_owner_id IS NOT NULL
  AND @seed_hostel_id IS NOT NULL
  AND NOT EXISTS (
      SELECT 1 FROM hostellers
      WHERE owner_id = @seed_owner_id AND phone = @sample_hosteller_phone
  );

SET @sample_hosteller_id = (
    SELECT hosteller_id FROM hostellers
    WHERE owner_id = @seed_owner_id AND phone = @sample_hosteller_phone
    LIMIT 1
);
SET @sample_bed_id = (
    SELECT b.bed_id
    FROM beds b
    JOIN rooms r ON r.room_id = b.room_id
    WHERE r.hostel_id = @seed_hostel_id
      AND NOT EXISTS (
          SELECT 1 FROM admissions a
          WHERE a.bed_id = b.bed_id AND a.admission_status = 'ACTIVE'
      )
    ORDER BY b.bed_id
    LIMIT 1
);

INSERT INTO admissions (
    hosteller_id, bed_id, admission_status, joining_date, expected_vacating_date,
    actual_vacating_date, monthly_fee, advance_amount, outstanding_due,
    next_due_date, payment_status
)
SELECT @sample_hosteller_id, @sample_bed_id, 'COMPLETED', '2021-01-01', '2025-12-31',
       '2025-12-31', 18000.00, 18000.00, 0.00, NULL, 'PAID'
WHERE @sample_hosteller_id IS NOT NULL
  AND @sample_bed_id IS NOT NULL
  AND NOT EXISTS (
      SELECT 1 FROM admissions
      WHERE hosteller_id = @sample_hosteller_id AND joining_date = '2021-01-01'
  );

SET @sample_admission_id = (
    SELECT admission_id FROM admissions
    WHERE hosteller_id = @sample_hosteller_id AND joining_date = '2021-01-01'
    LIMIT 1
);

INSERT INTO billing_cycles (
    admission_id, billing_period, due_date, amount, amount_paid, billing_status
)
WITH RECURSIVE sample_periods AS (
    SELECT DATE('2021-01-01') AS billing_period
    UNION ALL
    SELECT DATE_ADD(billing_period, INTERVAL 1 MONTH)
    FROM sample_periods
    WHERE billing_period < '2025-12-01'
)
SELECT @sample_admission_id, sample_periods.billing_period,
       sample_periods.billing_period,
       18000.00, 18000.00, 'PAID'
FROM sample_periods
WHERE @sample_admission_id IS NOT NULL
  AND NOT EXISTS (
      SELECT 1 FROM billing_cycles bc
      WHERE bc.admission_id = @sample_admission_id
        AND bc.billing_period = sample_periods.billing_period
  );

INSERT INTO payments (
    billing_cycle_id, amount, payment_date, payment_method, reference_number, notes
)
SELECT bc.billing_cycle_id, bc.amount, bc.due_date, 'UPI',
       CONCAT('DEMO-TURNOVER-', DATE_FORMAT(bc.billing_period, '%Y%m')),
       'Development sample payment'
FROM billing_cycles bc
WHERE bc.admission_id = @sample_admission_id
  AND bc.billing_period BETWEEN '2021-01-01' AND '2025-12-01'
  AND NOT EXISTS (
      SELECT 1 FROM payments p WHERE p.billing_cycle_id = bc.billing_cycle_id
  );

INSERT INTO expenses (hostel_id, category, description, amount, expense_date)
SELECT @seed_hostel_id, 'UTILITIES', 'Water pump electricity top-up', 2400.00,
       DATE_SUB(CURRENT_DATE, INTERVAL 1 DAY)
WHERE @seed_hostel_id IS NOT NULL
  AND NOT EXISTS (
      SELECT 1 FROM expenses e
      WHERE e.hostel_id = @seed_hostel_id
        AND e.description = 'Water pump electricity top-up'
        AND e.expense_date = DATE_SUB(CURRENT_DATE, INTERVAL 1 DAY)
  );

INSERT INTO expenses (hostel_id, category, description, amount, expense_date)
SELECT @seed_hostel_id, 'MAINTENANCE', 'Tank cleaning and plumbing', 3900.00,
       DATE_SUB(CURRENT_DATE, INTERVAL 4 DAY)
WHERE @seed_hostel_id IS NOT NULL
  AND NOT EXISTS (
      SELECT 1 FROM expenses e
      WHERE e.hostel_id = @seed_hostel_id
        AND e.description = 'Tank cleaning and plumbing'
        AND e.expense_date = DATE_SUB(CURRENT_DATE, INTERVAL 4 DAY)
  );

INSERT INTO expenses (hostel_id, category, description, amount, expense_date)
SELECT @seed_hostel_id, 'HOUSEKEEPING', 'Cleaning supplies restock', 1650.00,
       DATE_SUB(CURRENT_DATE, INTERVAL 7 DAY)
WHERE @seed_hostel_id IS NOT NULL
  AND NOT EXISTS (
      SELECT 1 FROM expenses e
      WHERE e.hostel_id = @seed_hostel_id
        AND e.description = 'Cleaning supplies restock'
        AND e.expense_date = DATE_SUB(CURRENT_DATE, INTERVAL 7 DAY)
  );

INSERT INTO expenses (hostel_id, category, description, amount, expense_date)
SELECT @seed_hostel_id, 'INTERNET', 'Router and broadband service', 1800.00,
       DATE_SUB(CURRENT_DATE, INTERVAL 10 DAY)
WHERE @seed_hostel_id IS NOT NULL
  AND NOT EXISTS (
      SELECT 1 FROM expenses e
      WHERE e.hostel_id = @seed_hostel_id
        AND e.description = 'Router and broadband service'
        AND e.expense_date = DATE_SUB(CURRENT_DATE, INTERVAL 10 DAY)
  );

COMMIT;

SELECT @seed_owner_email AS owner_email,
       @seed_hostel_name AS hostel_name,
       @sample_admission_id AS sample_admission_id,
       (SELECT COUNT(*) FROM payments p
        JOIN billing_cycles bc ON bc.billing_cycle_id = p.billing_cycle_id
        WHERE bc.admission_id = @sample_admission_id) AS sample_payment_count,
       (SELECT COUNT(*) FROM expenses e WHERE e.hostel_id = @seed_hostel_id
        AND e.description IN ('Water pump electricity top-up', 'Tank cleaning and plumbing',
                              'Cleaning supplies restock', 'Router and broadband service')) AS sample_expense_count;
