-- Extend hostel contact and location details.

ALTER TABLE hostels
    ADD COLUMN address_line_2 VARCHAR(255) NULL AFTER address_line,
    ADD COLUMN pincode VARCHAR(20) NULL AFTER city,
    ADD COLUMN state VARCHAR(100) NULL AFTER pincode,
    ADD COLUMN country VARCHAR(100) NULL AFTER state,
    ADD COLUMN location_url VARCHAR(500) NULL AFTER country;
