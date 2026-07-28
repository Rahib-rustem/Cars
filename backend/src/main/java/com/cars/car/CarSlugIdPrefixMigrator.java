package com.cars.car;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

/**
 * Migrates legacy {@code make-model-year-id} slugs to {@code id-make-model-year}.
 * Idempotent — safe on every boot.
 */
@Slf4j
@Component
@Order(50)
@RequiredArgsConstructor
public class CarSlugIdPrefixMigrator implements ApplicationRunner {

    private final CarService carService;

    @Override
    public void run(ApplicationArguments args) {
        try {
            int updated = carService.ensureIdPrefixedSlugs();
            if (updated > 0) {
                log.info("Car slug migrate: updated {} listings to id-prefix format (id-make-model-year)", updated);
            }
        } catch (Exception e) {
            log.warn("Car slug migrate skipped: {}", e.getMessage());
        }
    }
}
