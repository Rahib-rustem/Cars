package com.cars.dashboard;

import com.cars.analytics.ListingStatsService.DayStats;
import com.cars.analytics.ListingStatsService.StatsTotals;

import java.time.LocalDate;
import java.util.List;

/** One listing's activity per Baku day, every day in [from, to] present (zeros included). */
public record ListingDailyStatsResponse(
        Long carId,
        /** "Make Model Year", for the page heading. */
        String carTitle,
        LocalDate from,
        LocalDate to,
        List<DayStats> days,
        StatsTotals totals
) {
}
