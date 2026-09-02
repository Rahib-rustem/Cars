ALTER TABLE dealers
    ADD COLUMN operates_salon BOOLEAN NOT NULL DEFAULT TRUE;

ALTER TABLE importer_applications
    ADD COLUMN operates_salon BOOLEAN NOT NULL DEFAULT TRUE;

-- Legacy importer rows are dealers without a physical salon.
UPDATE dealers SET operates_salon = FALSE WHERE business_type = 'IMPORTER';
UPDATE importer_applications SET operates_salon = FALSE WHERE business_type = 'IMPORTER';
