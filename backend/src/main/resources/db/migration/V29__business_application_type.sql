-- Business applications: one flow for Salon (SHOWROOM) and Importer (IMPORTER) upgrades.
ALTER TABLE importer_applications
    ADD COLUMN business_type VARCHAR(20) NOT NULL DEFAULT 'IMPORTER';
