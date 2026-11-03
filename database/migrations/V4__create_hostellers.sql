-- Flyway migration V4
-- Creates hostel residents.

CREATE TABLE hostellers (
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
