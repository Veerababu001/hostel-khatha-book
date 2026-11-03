-- Flyway migration V6
-- Reporting views used by the dashboard.

CREATE VIEW v_room_occupancy AS
SELECT
    h.hostel_id,
    h.hostel_name,
    r.room_id,
    r.floor_number,
    r.floor_name,
    r.room_number,
    COUNT(b.bed_id) AS total_beds,
    SUM(CASE WHEN b.bed_status IN ('OCCUPIED', 'VACATING_SOON', 'PAYMENT_OVERDUE') THEN 1 ELSE 0 END) AS occupied_beds,
    SUM(CASE WHEN b.bed_status = 'AVAILABLE' THEN 1 ELSE 0 END) AS available_beds,
    SUM(CASE WHEN b.bed_status = 'PAYMENT_OVERDUE' THEN 1 ELSE 0 END) AS overdue_beds
FROM hostels h
JOIN rooms r ON r.hostel_id = h.hostel_id
LEFT JOIN beds b ON b.room_id = r.room_id
GROUP BY h.hostel_id, h.hostel_name, r.room_id, r.floor_number, r.floor_name, r.room_number;

CREATE VIEW v_hostel_financial_summary AS
SELECT
    h.hostel_id,
    h.hostel_name,
    COALESCE(SUM(CASE WHEN a.admission_status IN ('ACTIVE', 'VACATING') THEN a.monthly_fee ELSE 0 END), 0.00) AS monthly_revenue,
    h.monthly_food_expense,
    COALESCE(SUM(CASE WHEN a.admission_status IN ('ACTIVE', 'VACATING') THEN a.outstanding_due ELSE 0 END), 0.00) AS payment_due,
    COALESCE((SELECT SUM(r2.monthly_room_expense) FROM rooms r2 WHERE r2.hostel_id = h.hostel_id), 0.00) AS room_expenses
FROM hostels h
LEFT JOIN rooms r ON r.hostel_id = h.hostel_id
LEFT JOIN beds b ON b.room_id = r.room_id
LEFT JOIN admissions a ON a.bed_id = b.bed_id
GROUP BY h.hostel_id, h.hostel_name, h.monthly_food_expense;
