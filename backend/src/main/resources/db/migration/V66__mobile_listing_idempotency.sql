ALTER TABLE cars
    ADD COLUMN mobile_submission_key VARCHAR(64),
    ADD COLUMN mobile_submission_user_id BIGINT REFERENCES users(id) ON DELETE SET NULL;

CREATE UNIQUE INDEX uq_cars_mobile_submission
    ON cars (mobile_submission_user_id, mobile_submission_key)
    WHERE mobile_submission_key IS NOT NULL;
