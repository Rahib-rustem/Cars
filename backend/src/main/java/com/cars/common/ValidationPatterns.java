package com.cars.common;

/** Shared {@code @Pattern} regexes — {@code @Pattern(regexp=...)} needs a compile-time constant,
 * so these can't live as pre-compiled {@code Pattern} objects. */
public final class ValidationPatterns {

    private ValidationPatterns() {}

    /**
     * Real Azerbaijani mobile numbers only — used where SMS delivery is required (OTP send/verify).
     * Landlines and made-up digit strings are rejected: after an optional {@code +994}/{@code 994}
     * country code or a local leading {@code 0}, the number must start with one of the eight mobile
     * operator prefixes actually issued in Azerbaijan (Azercell 010/050/051, Bakcell 055/099, Nar
     * Mobile 070/077, Naxtel 060 — national plan, ITU), followed by exactly 7 subscriber digits.
     * Before 2026-11-27 010 and 060 were missing: their owners could not sign in at all.
     * Accepts, for the same real number: {@code +994501234567}, {@code 994501234567},
     * {@code 0501234567}, {@code 501234567}.
     */
    public static final String AZ_MOBILE_PHONE = "^(\\+?994|0)?(10|50|51|55|60|70|77|99)\\d{7}$";

    /**
     * A listing's contact number (stored form {@code +994} + 9 digits): a real Azerbaijani mobile
     * or city line — salons often list a landline. Mobile 10/50/51 Azercell, 55/99 Bakcell, 70/77
     * Nar, 60 Naxtel; fixed 12 Baku, 18 Sumqayıt, 20–26 regions, 36 Nakhchivan (national plan since
     * 2011-08-01). Mirrored by {@code isAzContactPhone} (web) and {@code isAzContactPhone} (app).
     * Before 2026-11-26 any 9 digits passed — 011… or 000… included (R7).
     *
     * @example +994501234567 ✓ · +994123456789 ✓ (Baku) · +994111234567 ✗ · +994881234567 ✗
     */
    public static final String AZ_CONTACT_PHONE = "^\\+994(10|50|51|55|60|70|77|99|12|18|2[0-6]|36)\\d{7}$";
}
