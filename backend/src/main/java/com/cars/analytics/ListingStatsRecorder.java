package com.cars.analytics;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.Clock;
import java.time.LocalDate;

/**
 * Counts a listing's views and phone reveals per Baku day (`listing_daily_stats`) for the dealer's
 * analytics. Never breaks the caller: the upsert runs in its own transaction (a failed statement
 * must not abort the caller's Postgres transaction) and any failure is logged with its cause and
 * swallowed — the buyer still gets the page / the number.
 */
@Slf4j
@Component
public class ListingStatsRecorder {

    enum Counter {
        VIEWS("views"),
        PHONE_REVEALS("phone_reveals");

        final String column;

        Counter(String column) {
            this.column = column;
        }
    }

    private final JdbcTemplate jdbc;
    private final TransactionTemplate tx;
    private final Clock clock;

    @Autowired
    public ListingStatsRecorder(JdbcTemplate jdbc, PlatformTransactionManager transactionManager) {
        this(jdbc, transactionManager, Clock.system(AnalyticsDays.BAKU));
    }

    ListingStatsRecorder(JdbcTemplate jdbc, PlatformTransactionManager transactionManager, Clock clock) {
        this.jdbc = jdbc;
        this.tx = new TransactionTemplate(transactionManager);
        this.tx.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
        this.clock = clock;
    }

    public void view(Long carId) {
        increment(carId, Counter.VIEWS);
    }

    public void phoneReveal(Long carId) {
        increment(carId, Counter.PHONE_REVEALS);
    }

    private void increment(Long carId, Counter counter) {
        if (carId == null) {
            return;
        }
        LocalDate day = LocalDate.now(clock);
        String sql = "INSERT INTO listing_daily_stats (car_id, day, " + counter.column + ") VALUES (?, ?, 1) "
                + "ON CONFLICT (car_id, day) DO UPDATE SET " + counter.column
                + " = listing_daily_stats." + counter.column + " + 1";
        try {
            tx.executeWithoutResult(status -> jdbc.update(sql, carId, day));
        } catch (RuntimeException e) {
            log.warn("Listing stats: could not count {} for car {} on {}", counter, carId, day, e);
        }
    }
}
