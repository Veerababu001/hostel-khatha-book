-- One-time development-only helper for demo data loaded by the earlier seed.
-- Create a real owner with POST /api/v1/auth/signup, set the email below,
-- review the IDs, and run this only against the local development database.

USE hostel_katha_book_dev;

SET @legacy_demo_owner_id = 1;
SET @registered_owner_email = 'replace-with-your-registered-owner-email@example.com';
SET @registered_owner_id = (
    SELECT owner_id
    FROM owners
    WHERE email = @registered_owner_email
);

START TRANSACTION;

UPDATE hostels
SET owner_id = @registered_owner_id
WHERE owner_id = @legacy_demo_owner_id
  AND hostel_id IN (1, 2)
  AND @registered_owner_id IS NOT NULL
  AND @registered_owner_id <> @legacy_demo_owner_id;

UPDATE hostellers
SET owner_id = @registered_owner_id
WHERE owner_id = @legacy_demo_owner_id
  AND hosteller_id IN (1, 2, 3)
  AND @registered_owner_id IS NOT NULL
  AND @registered_owner_id <> @legacy_demo_owner_id;

-- The admission trigger marks every active bed occupied; restore this demo's overdue marker.
UPDATE beds
SET bed_status = 'PAYMENT_OVERDUE'
WHERE bed_id = 2
  AND EXISTS (
      SELECT 1
      FROM billing_cycles c
      JOIN admissions a ON a.admission_id = c.admission_id
      WHERE a.bed_id = 2 AND c.billing_status = 'OVERDUE' AND c.amount_paid < c.amount
  );

COMMIT;

SELECT @registered_owner_id AS assigned_owner_id,
       (SELECT COUNT(*) FROM hostels WHERE owner_id = @registered_owner_id) AS assigned_hostels,
       (SELECT COUNT(*) FROM hostellers WHERE owner_id = @registered_owner_id) AS assigned_hostellers;
