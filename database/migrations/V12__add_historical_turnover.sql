CREATE TABLE historical_turnovers (
    historical_turnover_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    hostel_id BIGINT UNSIGNED NOT NULL,
    turnover_year SMALLINT UNSIGNED NOT NULL,
    amount DECIMAL(12, 2) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (historical_turnover_id),
    UNIQUE KEY uk_historical_turnovers_hostel_year (hostel_id, turnover_year),
    CONSTRAINT fk_historical_turnovers_hostel FOREIGN KEY (hostel_id) REFERENCES hostels (hostel_id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT chk_historical_turnovers_year CHECK (turnover_year >= 2010),
    CONSTRAINT chk_historical_turnovers_amount CHECK (amount >= 0.00)
) ENGINE=InnoDB;
