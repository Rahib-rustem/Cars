package com.cars.customs;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;

/**
 * Listings store only a model year, but the government calculator wants a manufacture
 * date (dd.MM.yyyy) because its excise/utilization brackets depend on vehicle age.
 * 1 July is used as the mid-year guess — it halves the worst-case error versus 1 January
 * or 31 December. A current-year car before July would land in the future, so the guess
 * is capped at today. Any figure computed from this is an estimate and is flagged as such.
 */
final class IssueDateApproximator {

    private static final DateTimeFormatter FORMAT = DateTimeFormatter.ofPattern("dd.MM.yyyy");

    private IssueDateApproximator() {}

    static String approximate(int year, LocalDate today) {
        LocalDate guess = LocalDate.of(year, 7, 1);
        return (guess.isAfter(today) ? today : guess).format(FORMAT);
    }
}
