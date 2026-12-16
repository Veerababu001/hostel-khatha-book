-- Flyway migration V3
-- Creates rooms and beds within hostels.

CREATE TABLE rooms (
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
    CONSTRAINT fk_rooms_hostel FOREIGN KEY (hostel_id) REFERENCES hostels (hostel_id)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT chk_rooms_floor_number CHECK (floor_number >= 0),
    CONSTRAINT chk_rooms_expense CHECK (monthly_room_expense >= 0)
) ENGINE=InnoDB;

CREATE TABLE beds (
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
    CONSTRAINT fk_beds_room FOREIGN KEY (room_id) REFERENCES rooms (room_id)
        ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB;
