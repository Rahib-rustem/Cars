package com.cars.vehicle;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * Reloads the in-memory catalog when the catalog tables change outside the admin API — the
 * JSON → DB resync (scripts/resync-catalog-db.py) writes straight to Postgres, so before this the
 * site kept serving the old generations until someone restarted the backend (2026-10-20).
 * Admin writes already refresh through {@link VehicleCatalogChangeRelay}; this only catches
 * out-of-band changes. Each instance checks its own DB view, so no Redis is needed.
 */
@Component
@RequiredArgsConstructor
@Slf4j
@ConditionalOnProperty(name = "app.vehicle-catalog.db-watch.enabled", havingValue = "true", matchIfMissing = true)
public class VehicleCatalogDbChangeWatcher {

    /** Latest write + row count per catalog table: any insert, update or delete changes it. */
    static final String SIGNATURE_SQL = """
            SELECT concat_ws('|',
              (SELECT concat(max(updated_at), ':', count(*)) FROM vehicle_makes),
              (SELECT concat(max(updated_at), ':', count(*)) FROM vehicle_model_groups),
              (SELECT concat(max(updated_at), ':', count(*)) FROM vehicle_models),
              (SELECT concat(max(updated_at), ':', count(*)) FROM vehicle_generations),
              (SELECT concat(max(updated_at), ':', count(*)) FROM vehicle_modifications))
            """;

    private final JdbcTemplate jdbcTemplate;
    private final VehicleCatalogService vehicleCatalogService;

    private volatile String lastSignature;

    @Scheduled(
            initialDelayString = "${app.vehicle-catalog.db-watch.interval-ms:60000}",
            fixedDelayString = "${app.vehicle-catalog.db-watch.interval-ms:60000}"
    )
    public void checkForChanges() {
        String signature;
        try {
            signature = jdbcTemplate.queryForObject(SIGNATURE_SQL, String.class);
        } catch (Exception e) {
            log.warn("Vehicle catalog change check failed, keeping the current cache: {}", e.toString());
            return;
        }
        if (lastSignature == null) {
            lastSignature = signature;  // first look after startup: the cache was just built
            return;
        }
        if (!lastSignature.equals(signature)) {
            log.info("Vehicle catalog tables changed outside the admin API — reloading the catalog cache");
            vehicleCatalogService.refreshCache();
            lastSignature = signature;
        }
    }
}
