package com.cars.car;

/**
 * Listing create stores engine size in cubic centimetres. The public filter is labelled sm³
 * but buyers often type liters (1.6) the same way the create form does. Values below 30 are
 * treated as liters; larger values stay as cc. Invalid input is ignored rather than 400/500.
 */
public final class EngineSizeCc {

    static final double LITER_THRESHOLD = 30d;

    private EngineSizeCc() {}

    public static Integer parse(String raw) {
        if (raw == null || raw.isBlank()) {
            return null;
        }
        try {
            double n = Double.parseDouble(raw.trim().replace(',', '.'));
            if (!(n > 0) || Double.isInfinite(n)) {
                return null;
            }
            if (n < LITER_THRESHOLD) {
                return (int) Math.round(n * 1000);
            }
            return (int) Math.round(n);
        } catch (NumberFormatException e) {
            return null;
        }
    }
}
