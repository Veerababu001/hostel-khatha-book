-- Run after migrations in a disposable or staging database.
-- This file is intentionally read-only.

SELECT 'owners' AS object_name, COUNT(*) AS row_count FROM owners
UNION ALL
SELECT 'hostels', COUNT(*) FROM hostels
UNION ALL
SELECT 'rooms', COUNT(*) FROM rooms
UNION ALL
SELECT 'beds', COUNT(*) FROM beds
UNION ALL
SELECT 'hostellers', COUNT(*) FROM hostellers
UNION ALL
SELECT 'admissions', COUNT(*) FROM admissions
UNION ALL
SELECT 'billing_cycles', COUNT(*) FROM billing_cycles
UNION ALL
SELECT 'payments', COUNT(*) FROM payments
UNION ALL
SELECT 'expenses', COUNT(*) FROM expenses
UNION ALL
SELECT 'historical_turnovers', COUNT(*) FROM historical_turnovers
UNION ALL
SELECT 'password_reset_tokens', COUNT(*) FROM password_reset_tokens;

SELECT COUNT(*) AS orphan_hostels
FROM hostels h
LEFT JOIN owners o ON o.owner_id = h.owner_id
WHERE o.owner_id IS NULL;

SELECT COUNT(*) AS invalid_hostel_elevation_designs
FROM hostels
WHERE elevation_design NOT IN ('courtyard', 'brick', 'modern');

SELECT COUNT(*) AS orphan_rooms
FROM rooms r
LEFT JOIN hostels h ON h.hostel_id = r.hostel_id
WHERE h.hostel_id IS NULL;

SELECT COUNT(*) AS orphan_beds
FROM beds b
LEFT JOIN rooms r ON r.room_id = b.room_id
WHERE r.room_id IS NULL;

SELECT COUNT(*) AS orphan_admissions
FROM admissions a
LEFT JOIN hostellers h ON h.hosteller_id = a.hosteller_id
LEFT JOIN beds b ON b.bed_id = a.bed_id
WHERE h.hosteller_id IS NULL OR b.bed_id IS NULL;

SELECT COUNT(*) AS orphan_hosteller_owners
FROM hostellers h
LEFT JOIN owners o ON o.owner_id = h.owner_id
WHERE h.owner_id IS NOT NULL AND o.owner_id IS NULL;

SELECT COUNT(*) AS orphan_billing_cycles
FROM billing_cycles c
LEFT JOIN admissions a ON a.admission_id = c.admission_id
WHERE a.admission_id IS NULL;

SELECT COUNT(*) AS orphan_payments
FROM payments p
LEFT JOIN billing_cycles c ON c.billing_cycle_id = p.billing_cycle_id
WHERE c.billing_cycle_id IS NULL;

SELECT COUNT(*) AS orphan_expenses
FROM expenses e
LEFT JOIN hostels h ON h.hostel_id = e.hostel_id
WHERE h.hostel_id IS NULL;

SELECT COUNT(*) AS orphan_historical_turnovers
FROM historical_turnovers t
LEFT JOIN hostels h ON h.hostel_id = t.hostel_id
WHERE h.hostel_id IS NULL;

SELECT COUNT(*) AS orphan_password_reset_tokens
FROM password_reset_tokens t
LEFT JOIN owners o ON o.owner_id = t.owner_id
WHERE o.owner_id IS NULL;
