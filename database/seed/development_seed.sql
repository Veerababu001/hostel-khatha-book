-- Demo records for manager presentation.
-- Run all migrations first, then run this file once in development only.

USE hostel_katha_book_dev;

INSERT INTO owners (owner_id, full_name, email, phone, password_hash)
VALUES (1, 'Vivek Kumar', 'vivek.kumar@example.com', '+919876500001', '$2a$10$demoHashReplaceInApplication');

INSERT INTO hostels (hostel_id, owner_id, hostel_name, location, address_line, city, monthly_food_expense)
VALUES
    (1, 1, 'Maple House', 'Koramangala, Bengaluru', '12A 5th Block', 'Bengaluru', 68200.00),
    (2, 1, 'Cedar Courtyard', 'Indiranagar, Bengaluru', '44 2nd Main Road', 'Bengaluru', 28700.00);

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

INSERT INTO hostellers (hosteller_id, full_name, phone, email, status)
VALUES
    (1, 'Aarav Mehta', '+919876521001', 'aarav.mehta@example.com', 'ACTIVE'),
    (2, 'Rohan Shah', '+919876521002', 'rohan.shah@example.com', 'ACTIVE'),
    (3, 'Nisha Menon', '+919876521004', 'nisha.menon@example.com', 'ACTIVE');

INSERT INTO admissions (admission_id, hosteller_id, bed_id, admission_status, joining_date, expected_vacating_date, monthly_fee, advance_amount, outstanding_due, next_due_date, payment_status)
VALUES
    (1, 1, 1, 'ACTIVE', '2025-01-12', '2026-01-11', 18500.00, 37000.00, 0.00, '2026-12-01', 'PAID'),
    (2, 2, 2, 'ACTIVE', '2025-03-03', '2026-03-02', 18500.00, 18500.00, 3700.00, '2026-11-01', 'OVERDUE'),
    (3, 3, 4, 'VACATING', '2025-02-18', '2025-11-30', 19500.00, 39000.00, 0.00, '2026-11-01', 'PAID');

-- Presentation queries
SELECT * FROM owners;
SELECT * FROM hostels;
SELECT * FROM rooms;
SELECT * FROM beds;
SELECT * FROM hostellers;
SELECT * FROM admissions;
SELECT * FROM v_room_occupancy;
SELECT * FROM v_hostel_financial_summary;
