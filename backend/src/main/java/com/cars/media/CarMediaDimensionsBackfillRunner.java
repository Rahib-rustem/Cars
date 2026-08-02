package com.cars.media;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

/**
 * Backfills width/height on listing photos saved before those columns existed.
 * Idempotent — safe on every boot.
 */
@Slf4j
@Component
@Order(51)
@RequiredArgsConstructor
public class CarMediaDimensionsBackfillRunner implements ApplicationRunner {

    private final MediaService mediaService;

    @Override
    public void run(ApplicationArguments args) {
        try {
            int updated = mediaService.backfillMediaDimensions();
            if (updated > 0) {
                log.info("Car media dimensions backfill: updated {} photo(s)", updated);
            }
        } catch (Exception e) {
            log.warn("Car media dimensions backfill skipped: {}", e.getMessage());
        }
    }
}
