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
SELECT 'admissions', COUNT(*) FROM admissions;

SELECT COUNT(*) AS orphan_hostels
FROM hostels h
LEFT JOIN owners o ON o.owner_id = h.owner_id
WHERE o.owner_id IS NULL;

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
