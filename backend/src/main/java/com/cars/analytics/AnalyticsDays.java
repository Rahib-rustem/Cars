package com.cars.analytics;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;

/**
 * Analytics days are Asia/Baku calendar days. Row timestamps (`favorites.created_at`,
 * `inquiries.created_at`) are the JVM's local time, so day boundaries are converted into that zone
 * before they reach a query, and timestamps back into Baku days when bucketing.
 */
public final class AnalyticsDays {

    public static final ZoneId BAKU = ZoneId.of("Asia/Baku");

    private AnalyticsDays() {
    }

    /** Start of the given Baku day, as the JVM-local timestamp rows are stored in. */
    public static LocalDateTime startOf(LocalDate bakuDay) {
        return bakuDay.atStartOfDay(BAKU).withZoneSameInstant(ZoneId.systemDefault()).toLocalDateTime();
    }

    /** The Baku day a JVM-local row timestamp falls on. */
    public static LocalDate bakuDayOf(LocalDateTime jvmLocal) {
        return jvmLocal.atZone(ZoneId.systemDefault()).withZoneSameInstant(BAKU).toLocalDate();
    }
}
