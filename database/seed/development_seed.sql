-- Demo records for manager presentation.
-- Create an owner through POST /api/v1/auth/signup first, then run this file once.
-- Change @seed_owner_email to the registered owner's email when needed.

USE hostel_katha_book_dev;

SET @seed_owner_email = 'vivek.kumar@example.com';
SET @seed_owner_id = (SELECT owner_id FROM owners WHERE email = @seed_owner_email);

INSERT INTO hostels (hostel_id, owner_id, hostel_name, location, address_line, city, monthly_food_expense)
VALUES
    (1, @seed_owner_id, 'Maple House', 'Koramangala, Bengaluru', '12A 5th Block', 'Bengaluru', 68200.00),
    (2, @seed_owner_id, 'Cedar Courtyard', 'Indiranagar, Bengaluru', '44 2nd Main Road', 'Bengaluru', 28700.00);

INSERT INTO rooms (room_id, hostel_id, floor_number, floor_name, room_number, room_type, monthly_room_expense, layout_x, layout_y, layout_width, layout_height)
VALUES
    (1, 1, 0, 'Ground Floor', '101', 'MIXED', 2500.00, 7.00, 15.00, 24.00, 30.00),
    (2, 1, 0, 'Ground Floor', '102', 'FEMALE', 2500.00, 36.00, 15.00, 21.00, 30.00),
    (3, 1, 1, 'First Floor', '204', 'MIXED', 2500.00, 7.00, 55.00, 24.00, 29.00),
    (4, 2, 0, 'Ground Floor', '101', 'MIXED', 2200.00, 7.00, 15.00, 24.00, 30.00);

INSERT INTO beds (bed_id, room_id, bed_number, bed_status)
VALUES
    (1, 1, 'B1', 'OCCUPIED'),
    (2, 1, 'B2', 'PAYMENT_OVERDUE'),
    (3, 1, 'B3', 'AVAILABLE'),
    (4, 2, 'B1', 'VACATING_SOON'),
    (5, 3, 'B1', 'OCCUPIED'),
    (6, 3, 'B2', 'AVAILABLE'),
    (7, 4, 'B1', 'OCCUPIED'),
    (8, 4, 'B2', 'AVAILABLE');

INSERT INTO hostellers (hosteller_id, owner_id, full_name, phone, email, status)
VALUES
    (1, @seed_owner_id, 'Aarav Mehta', '+919876521001', 'aarav.mehta@example.com', 'ACTIVE'),
    (2, @seed_owner_id, 'Rohan Shah', '+919876521002', 'rohan.shah@example.com', 'ACTIVE'),
    (3, @seed_owner_id, 'Nisha Menon', '+919876521004', 'nisha.menon@example.com', 'ACTIVE'),
    (4, @seed_owner_id, 'Samir Rao', '+919876521005', 'samir.rao@example.com', 'INACTIVE');

INSERT INTO admissions (admission_id, hosteller_id, bed_id, admission_status, joining_date, expected_vacating_date, monthly_fee, advance_amount, outstanding_due, next_due_date, payment_status)
VALUES
    (1, 1, 1, 'ACTIVE', '2025-01-12', '2026-01-11', 18500.00, 37000.00, 0.00, '2026-12-01', 'PAID'),
    (2, 2, 2, 'ACTIVE', '2025-03-03', '2026-03-02', 18500.00, 18500.00, 3700.00, '2026-11-01', 'OVERDUE'),
    (3, 3, 4, 'VACATING', '2025-02-18', '2025-11-30', 19500.00, 39000.00, 0.00, '2026-11-01', 'PAID'),
    (4, 4, 3, 'COMPLETED', '2021-01-01', '2025-12-31', 18000.00, 18000.00, 0.00, NULL, 'PAID');

-- Keep the demo opening balance in sync with the V9 billing ledger.
INSERT INTO billing_cycles (billing_cycle_id, admission_id, billing_period, due_date, amount, amount_paid, billing_status)
SELECT
    1,
    admission_id,
    DATE_SUB(next_due_date, INTERVAL (DAYOFMONTH(next_due_date) - 1) DAY),
    next_due_date,
    outstanding_due,
    0.00,
    CASE WHEN next_due_date < CURRENT_DATE THEN 'OVERDUE' ELSE 'PENDING' END
FROM admissions
WHERE admission_id = 2 AND outstanding_due > 0.00;

-- Add monthly paid cycles for the historical stay (2021–2025) and current
-- sample occupancy (January through October 2026) so the all-time turnover
-- chart has collected income across the full trailing five years.
INSERT INTO billing_cycles (admission_id, billing_period, due_date, amount, amount_paid, billing_status)
WITH RECURSIVE historical_periods AS (
    SELECT DATE('2021-01-01') AS billing_period
    UNION ALL
    SELECT DATE_ADD(billing_period, INTERVAL 1 MONTH)
    FROM historical_periods
    WHERE billing_period < '2025-12-01'
)
SELECT 4, billing_period, billing_period,
       18000.00, 18000.00, 'PAID'
FROM historical_periods;

INSERT INTO billing_cycles (admission_id, billing_period, due_date, amount, amount_paid, billing_status)
WITH RECURSIVE current_periods AS (
    SELECT DATE('2026-01-01') AS billing_period
    UNION ALL
    SELECT DATE_ADD(billing_period, INTERVAL 1 MONTH)
    FROM current_periods
    WHERE billing_period < '2026-10-01'
)
SELECT 1, billing_period, billing_period,
       18500.00, 18500.00, 'PAID'
FROM current_periods;

INSERT INTO payments (billing_cycle_id, amount, payment_date, payment_method, reference_number, notes)
SELECT billing_cycle_id, amount, due_date, 'UPI',
       CONCAT('DEMO-TURNOVER-', DATE_FORMAT(billing_period, '%Y%m')),
       'Development sample payment'
FROM billing_cycles
WHERE (admission_id = 4 AND billing_period BETWEEN '2021-01-01' AND '2025-12-01')
   OR (admission_id = 1 AND billing_period BETWEEN '2026-01-01' AND '2026-10-01');

-- V8 sets active beds to OCCUPIED; restore the financial status after loading the ledger.
UPDATE beds SET bed_status = 'PAYMENT_OVERDUE' WHERE bed_id = 2;

INSERT INTO expenses (expense_id, hostel_id, category, description, amount, expense_date)
VALUES
    (1, 1, 'UTILITIES', 'Monthly electricity and water', 4200.00, CURRENT_DATE),
    (2, 1, 'MAINTENANCE', 'Common area repairs', 1800.00, DATE_SUB(CURRENT_DATE, INTERVAL 1 DAY)),
    (3, 2, 'INTERNET', 'Monthly internet service', 3200.00, CURRENT_DATE),
    (4, 1, 'SUPPLIES', 'Cleaning and pantry supplies', 1450.00, DATE_SUB(CURRENT_DATE, INTERVAL 3 DAY)),
    (5, 2, 'MAINTENANCE', 'Bathroom plumbing service', 2300.00, DATE_SUB(CURRENT_DATE, INTERVAL 6 DAY));

-- Presentation queries
SELECT * FROM owners;
SELECT * FROM hostels;
SELECT * FROM rooms;
SELECT * FROM beds;
SELECT * FROM hostellers;
SELECT * FROM admissions;
SELECT * FROM v_room_occupancy;
SELECT * FROM v_hostel_financial_summary;
