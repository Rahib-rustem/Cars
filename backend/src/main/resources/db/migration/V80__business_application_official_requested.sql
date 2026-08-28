ALTER TABLE importer_applications
    ADD COLUMN official_requested BOOLEAN NOT NULL DEFAULT FALSE;
