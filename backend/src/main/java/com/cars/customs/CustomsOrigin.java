package com.cars.customs;

/**
 * The government calculator's {@code commerceType} — where the car was made and shipped from.
 * Values confirmed from e.customs.gov.az's own calculator bundle (2026-10-18): "nonFree"
 * ("Digər ölkələr") and "free" ("Azad ticarət sazişi bağlanan ölkədə istehsal olunub və oradan
 * gətirilir": Russia, Georgia, Moldova, Ukraine, Uzbekistan, Turkmenistan, Kazakhstan,
 * Kyrgyzstan, Tajikistan). FREE_TRADE zeroes the import duty (code 20) — so it must never be the
 * default: by-order cars come from Korea/US/EU/China/Japan, i.e. OTHER.
 */
public enum CustomsOrigin {
    OTHER("nonFree"),
    FREE_TRADE("free");

    private final String apiValue;

    CustomsOrigin(String apiValue) {
        this.apiValue = apiValue;
    }

    public String apiValue() {
        return apiValue;
    }

    public static CustomsOrigin orDefault(CustomsOrigin origin) {
        return origin == null ? OTHER : origin;
    }
}
