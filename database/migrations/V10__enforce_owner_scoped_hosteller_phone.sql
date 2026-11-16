-- Enforce the same per-owner hosteller phone uniqueness rule as the backend.
-- MySQL allows multiple NULL owner_id values, preserving unresolved legacy rows.

ALTER TABLE hostellers
    ADD UNIQUE KEY uk_hostellers_owner_phone (owner_id, phone);
