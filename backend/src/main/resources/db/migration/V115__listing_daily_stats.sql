-- Per-listing, per-day counters for the dealer's analytics (2026-11-05). Only views and phone
-- reveals are counted here — favorites and inquiries are counted from their own tables, so the
-- same fact is never stored twice. `day` is the Asia/Baku calendar day.
CREATE TABLE listing_daily_stats (
    car_id        BIGINT  NOT NULL REFERENCES cars(id) ON DELETE CASCADE,
    day           DATE    NOT NULL,
    views         INTEGER NOT NULL DEFAULT 0,
    phone_reveals INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (car_id, day)
);

CREATE INDEX idx_listing_daily_stats_day ON listing_daily_stats (day);
