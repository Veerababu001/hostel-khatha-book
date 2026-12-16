-- Flyway migration V2
-- Creates hostels owned by owners.

CREATE TABLE hostels (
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
    CONSTRAINT fk_hostels_owner FOREIGN KEY (owner_id) REFERENCES owners (owner_id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT chk_hostels_food_expense CHECK (monthly_food_expense >= 0)
) ENGINE=InnoDB;
