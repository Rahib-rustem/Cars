package com.cars.customs;

import com.cars.car.PriceCurrency;

import java.math.BigDecimal;
import java.math.RoundingMode;

/**
 * The fixed AZN rates the site shows prices with ("12 800 $ ≈ 21 760 ₼") — same numbers as the web
 * (packages/shared USD_AZN_RATE / EUR_AZN_RATE) and CustomsDutyService's defaults.
 */
public final class DisplayRates {

    public static final BigDecimal AZN_PER_USD = new BigDecimal("1.7");
    public static final BigDecimal AZN_PER_EUR = new BigDecimal("1.85");

    private DisplayRates() {}

    /** Null when amount is null; a null currency means AZN. */
    public static BigDecimal toAzn(BigDecimal amount, PriceCurrency currency) {
        if (amount == null) return null;
        PriceCurrency c = currency == null ? PriceCurrency.AZN : currency;
        BigDecimal azn = switch (c) {
            case AZN -> amount;
            case USD -> amount.multiply(AZN_PER_USD);
            case EUR -> amount.multiply(AZN_PER_EUR);
        };
        return azn.setScale(2, RoundingMode.HALF_UP);
    }
}
