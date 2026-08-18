package com.cars.common;

/** Shared {@code @Pattern} regexes — {@code @Pattern(regexp=...)} needs a compile-time constant,
 * so these can't live as pre-compiled {@code Pattern} objects. */
public final class ValidationPatterns {

    private ValidationPatterns() {}

    /**
     * Real Azerbaijani mobile numbers only — used where SMS delivery is required (OTP send/verify).
     * Landlines and made-up digit strings are rejected: after an optional {@code +994}/{@code 994}
     * country code or a local leading {@code 0}, the number must start with one of the six mobile
     * operator prefixes actually issued in Azerbaijan (Azercell 050/051, Bakcell 055/099, Nar
     * Mobile 070/077), followed by exactly 7 subscriber digits.
     * Accepts, for the same real number: {@code +994501234567}, {@code 994501234567},
     * {@code 0501234567}, {@code 501234567}.
     */
    public static final String AZ_MOBILE_PHONE = "^(\\+?994|0)?(50|51|55|70|77|99)\\d{7}$";
}
