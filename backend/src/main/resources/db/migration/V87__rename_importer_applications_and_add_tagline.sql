-- "Importer" is gone from the domain — every application is an Avtosalon (Diler / Distributor).
-- Rename the table (and its indexes) and add the one-line activity subtitle collected on the
-- single-step application, seeded onto dealers.tagline (already VARCHAR(80)) at approval.
ALTER TABLE importer_applications RENAME TO business_applications;

ALTER INDEX IF EXISTS idx_importer_applications_status RENAME TO idx_business_applications_status;
ALTER INDEX IF EXISTS idx_importer_applications_user   RENAME TO idx_business_applications_user;
ALTER SEQUENCE IF EXISTS importer_applications_id_seq  RENAME TO business_applications_id_seq;

ALTER TABLE business_applications
    ADD COLUMN tagline VARCHAR(80);
