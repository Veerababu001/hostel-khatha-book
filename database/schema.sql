-- Habitat Hostel Management - MySQL 8.0 schema
-- Presentation data can later be migrated into these tables through Spring Boot.

CREATE DATABASE IF NOT EXISTS habitat_hostel
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE habitat_hostel;

CREATE TABLE IF NOT EXISTS owners (
    owner_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    full_name VARCHAR(120) NOT NULL,
    email VARCHAR(160) NOT NULL,
    phone VARCHAR(20) NOT NULL,
    password_hash VARCHAR(255) NULL,
    status ENUM('ACTIVE', 'INACTIVE') NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (owner_id),
    UNIQUE KEY uk_owners_email (email),
    UNIQUE KEY uk_owners_phone (phone)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS hostels (
    hostel_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    owner_id BIGINT UNSIGNED NOT NULL,
    hostel_name VARCHAR(150) NOT NULL,
    location VARCHAR(255) NOT NULL,
    address_line VARCHAR(255) NULL,
    city VARCHAR(100) NULL,
    image_url VARCHAR(500) NULL,
    monthly_food_expense DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    status ENUM('ACTIVE', 'INACTIVE') NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (hostel_id),
    KEY idx_hostels_owner_id (owner_id),
    CONSTRAINT fk_hostels_owner
        FOREIGN KEY (owner_id) REFERENCES owners (owner_id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT chk_hostels_food_expense CHECK (monthly_food_expense >= 0)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS rooms (
    room_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    hostel_id BIGINT UNSIGNED NOT NULL,
    floor_number SMALLINT UNSIGNED NOT NULL,
    floor_name VARCHAR(80) NOT NULL,
    room_number VARCHAR(20) NOT NULL,
    room_type ENUM('SINGLE', 'DOUBLE', 'DORMITORY', 'MIXED', 'FEMALE', 'MALE', 'OTHER') NOT NULL DEFAULT 'DORMITORY',
    monthly_room_expense DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    layout_x DECIMAL(6, 2) NULL,
    layout_y DECIMAL(6, 2) NULL,
    layout_width DECIMAL(6, 2) NULL,
    layout_height DECIMAL(6, 2) NULL,
    status ENUM('ACTIVE', 'INACTIVE', 'UNDER_MAINTENANCE') NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (room_id),
    UNIQUE KEY uk_rooms_hostel_room_number (hostel_id, room_number),
    KEY idx_rooms_hostel_floor (hostel_id, floor_number),
    CONSTRAINT fk_rooms_hostel
        FOREIGN KEY (hostel_id) REFERENCES hostels (hostel_id)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT chk_rooms_floor_number CHECK (floor_number >= 0),
    CONSTRAINT chk_rooms_expense CHECK (monthly_room_expense >= 0)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS beds (
    bed_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    room_id BIGINT UNSIGNED NOT NULL,
    bed_number VARCHAR(20) NOT NULL,
    bed_status ENUM('AVAILABLE', 'OCCUPIED', 'VACATING_SOON', 'PAYMENT_OVERDUE', 'UNDER_MAINTENANCE') NOT NULL DEFAULT 'AVAILABLE',
    notes VARCHAR(500) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (bed_id),
    UNIQUE KEY uk_beds_room_bed_number (room_id, bed_number),
    KEY idx_beds_status (bed_status),
    CONSTRAINT fk_beds_room
        FOREIGN KEY (room_id) REFERENCES rooms (room_id)
        ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS hostellers (
    hosteller_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    full_name VARCHAR(120) NOT NULL,
    phone VARCHAR(20) NOT NULL,
    email VARCHAR(160) NULL,
    profile_image_url VARCHAR(500) NULL,
    emergency_contact_name VARCHAR(120) NULL,
    emergency_contact_phone VARCHAR(20) NULL,
    identity_document_type VARCHAR(50) NULL,
    identity_document_number VARCHAR(100) NULL,
    status ENUM('ACTIVE', 'INACTIVE') NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (hosteller_id),
    KEY idx_hostellers_phone (phone),
    KEY idx_hostellers_name (full_name)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS admissions (
    admission_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    hosteller_id BIGINT UNSIGNED NOT NULL,
    bed_id BIGINT UNSIGNED NOT NULL,
    admission_status ENUM('ACTIVE', 'VACATING', 'COMPLETED', 'CANCELLED') NOT NULL DEFAULT 'ACTIVE',
    joining_date DATE NOT NULL,
    expected_vacating_date DATE NULL,
    actual_vacating_date DATE NULL,
    monthly_fee DECIMAL(12, 2) NOT NULL,
    advance_amount DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    outstanding_due DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    next_due_date DATE NULL,
    payment_status ENUM('PAID', 'PENDING', 'OVERDUE', 'PARTIALLY_PAID') NOT NULL DEFAULT 'PENDING',
    notes VARCHAR(500) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (admission_id),
    KEY idx_admissions_hosteller_id (hosteller_id),
    KEY idx_admissions_bed_status (bed_id, admission_status),
    KEY idx_admissions_payment_status (payment_status, next_due_date),
    CONSTRAINT fk_admissions_hosteller
        FOREIGN KEY (hosteller_id) REFERENCES hostellers (hosteller_id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_admissions_bed
        FOREIGN KEY (bed_id) REFERENCES beds (bed_id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT chk_admissions_dates CHECK (
        expected_vacating_date IS NULL OR expected_vacating_date >= joining_date
    ),
    CONSTRAINT chk_admissions_actual_date CHECK (
        actual_vacating_date IS NULL OR actual_vacating_date >= joining_date
    ),
    CONSTRAINT chk_admissions_money CHECK (
        monthly_fee >= 0 AND advance_amount >= 0 AND outstanding_due >= 0
    )
) ENGINE=InnoDB;

-- Useful read-only views for the dashboard.
CREATE OR REPLACE VIEW v_room_occupancy AS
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

CREATE OR REPLACE VIEW v_hostel_financial_summary AS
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
