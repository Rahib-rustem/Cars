-- Duplicate reports (same reporter, same car) were never prevented — keep only the
-- earliest one per pair before the unique constraint below makes that impossible going
-- forward.
DELETE FROM listing_reports lr
    USING listing_reports newer
    WHERE lr.car_id = newer.car_id
      AND lr.reporter_id = newer.reporter_id
      AND lr.id > newer.id;

ALTER TABLE listing_reports
    ADD COLUMN reason VARCHAR(40);

-- Existing rows predate reasons entirely — their real reason is unknown, OTHER keeps
-- them queryable without discarding the free-text message they already have.
UPDATE listing_reports SET reason = 'OTHER' WHERE reason IS NULL;

ALTER TABLE listing_reports
    ALTER COLUMN reason SET NOT NULL,
    ALTER COLUMN message DROP NOT NULL;

ALTER TABLE listing_reports
    ADD CONSTRAINT uq_listing_reports_car_reporter UNIQUE (car_id, reporter_id);
