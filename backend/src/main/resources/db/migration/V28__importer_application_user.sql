ALTER TABLE importer_applications
    ADD COLUMN user_id BIGINT REFERENCES users(id);

UPDATE importer_applications application
SET user_id = dealer.user_id
FROM dealers dealer
WHERE application.dealer_id = dealer.id;

ALTER TABLE importer_applications
    ALTER COLUMN dealer_id DROP NOT NULL;

ALTER TABLE importer_applications
    ALTER COLUMN user_id SET NOT NULL;

CREATE INDEX idx_importer_applications_user ON importer_applications (user_id, created_at DESC);
