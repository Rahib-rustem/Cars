ALTER TABLE car_media
    ADD COLUMN system_watermarked BOOLEAN NOT NULL DEFAULT FALSE;

-- Existing listing images were processed by the legacy attach-time watermark flow.
UPDATE car_media
SET system_watermarked = TRUE
WHERE media_type = 'IMAGE';
