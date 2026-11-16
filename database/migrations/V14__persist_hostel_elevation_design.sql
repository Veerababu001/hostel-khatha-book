ALTER TABLE hostels
    ADD COLUMN elevation_design VARCHAR(30) NOT NULL DEFAULT 'courtyard'
        AFTER image_url,
    ADD CONSTRAINT chk_hostels_elevation_design
        CHECK (elevation_design IN ('courtyard', 'brick', 'modern'));
