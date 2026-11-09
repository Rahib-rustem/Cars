package com.cars.vehicle;

import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import java.util.List;
import java.util.Optional;

/**
 * Deploying a jar is enough to bring its catalog fixes to that environment's DB: once the backend
 * is up, the classpath catalog JSON is resynced into the vehicle_* tables
 * ({@link VehicleCatalogSourceResync}) — only when the JSON differs from the version last applied
 * here (vehicle_catalog_source_syncs, V120), so an ordinary restart writes nothing.
 * <p>
 * Before (until 2026-11-09): the resync was a manual script run per DB; prod never got one, so
 * every catalog fix shipped in the jar stayed invisible there.
 * <p>
 * Runs off the startup thread (the app serves the cached catalog meanwhile), in one transaction
 * under a Postgres advisory lock — with several instances starting at once, one resyncs and the
 * others see its fingerprint. A failure rolls everything back, is logged with its cause, and is
 * retried on the next start.
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class VehicleCatalogStartupResync {

    /** Arbitrary constant key for pg_try_advisory_xact_lock — only this job uses it. */
    static final long LOCK_KEY = 0x0CA7A10651AC0L;

    private final VehicleCatalogSourceResync resync;
    private final JdbcTemplate jdbc;
    private final PlatformTransactionManager transactionManager;
    private final VehicleCatalogChangeRelay changeRelay;
    private final ObjectMapper objectMapper;

    @Value("${app.vehicle-catalog.resync-on-startup:true}")
    private boolean enabled;

    @EventListener(ApplicationReadyEvent.class)
    public void onReady() {
        if (!enabled) {
            return;
        }
        Thread worker = new Thread(this::runOnce, "vehicle-catalog-resync");
        worker.setDaemon(true);
        worker.start();
    }

    public enum Outcome { APPLIED, UNCHANGED, LOCKED_ELSEWHERE }

    /** One startup resync; package-visible for tests, which call it synchronously. */
    Outcome runOnce() {
        try {
            var sources = resync.loadSources();
            String fingerprint = resync.fingerprint(sources);
            Outcome outcome = new TransactionTemplate(transactionManager).execute(tx -> {
                Boolean locked = jdbc.queryForObject("SELECT pg_try_advisory_xact_lock(?)", Boolean.class, LOCK_KEY);
                if (!Boolean.TRUE.equals(locked)) {
                    return Outcome.LOCKED_ELSEWHERE;
                }
                if (fingerprint.equals(lastFingerprint().orElse(null))) {
                    return Outcome.UNCHANGED;
                }
                try {
                    var result = resync.run(sources, true);
                    jdbc.update("INSERT INTO vehicle_catalog_source_syncs (fingerprint, counts, report) VALUES (?, ?, ?)",
                            fingerprint, objectMapper.writeValueAsString(result.counts()), result.report());
                    log.info("Vehicle catalog resynced from the jar's JSON ({} writes): {}", result.writes(), result.counts());
                    return Outcome.APPLIED;
                } catch (java.io.IOException e) {
                    throw new java.io.UncheckedIOException(e);
                }
            });
            switch (outcome) {
                case APPLIED -> changeRelay.publish();
                case UNCHANGED -> log.info("Vehicle catalog JSON unchanged since the last resync ({}), nothing to write",
                        fingerprint);
                case LOCKED_ELSEWHERE -> log.info("Vehicle catalog resync already running on another instance");
            }
            return outcome;
        } catch (Exception e) {
            log.error("Vehicle catalog resync failed — rolled back, the DB keeps its previous catalog; "
                    + "retried on the next start", e);
            return null;
        }
    }

    private Optional<String> lastFingerprint() {
        List<String> rows = jdbc.queryForList(
                "SELECT fingerprint FROM vehicle_catalog_source_syncs ORDER BY applied_at DESC, id DESC LIMIT 1",
                String.class);
        return rows.stream().findFirst();
    }
}
