-- Extra verification fields for business (showroom/importer) applications.
ALTER TABLE importer_applications
    ADD COLUMN IF NOT EXISTS city VARCHAR(100),
    ADD COLUMN IF NOT EXISTS address VARCHAR(500),
    ADD COLUMN IF NOT EXISTS website VARCHAR(300),
    ADD COLUMN IF NOT EXISTS contact_person_name VARCHAR(150),
    ADD COLUMN IF NOT EXISTS notes TEXT;
