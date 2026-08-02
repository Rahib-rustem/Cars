CREATE TABLE listing_reports (
    id            BIGSERIAL PRIMARY KEY,
    car_id        BIGINT       NOT NULL REFERENCES cars (id) ON DELETE CASCADE,
    reporter_id   BIGINT       NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    message       VARCHAR(1000) NOT NULL,
    created_at    TIMESTAMP    NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_listing_reports_car_id ON listing_reports (car_id);
CREATE INDEX idx_listing_reports_reporter_id ON listing_reports (reporter_id);
