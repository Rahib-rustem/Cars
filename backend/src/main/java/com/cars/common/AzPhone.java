package com.cars.common;

/**
 * One spelling per Azerbaijani mobile number. {@link ValidationPatterns#AZ_MOBILE_PHONE} accepts
 * 0501234567, 501234567, 994501234567 and +994501234567 for the same number; OTP rows, limits and
 * users are keyed by the phone string, so every format must collapse to {@code +994XXXXXXXXX}
 * before it is stored or counted (AUTH-OTP-030 — each spelling got its own 3-per-10-minutes budget
 * and could create a second account).
 */
public final class AzPhone {

    private AzPhone() {}

    /** @return {@code +994} + 9 digits, or the input unchanged when it isn't an AZ mobile number
     * (validation rejects those before they get here; unchanged keeps this a pure formatter). */
    public static String normalize(String raw) {
        if (raw == null) return null;
        String digits = raw.replaceAll("[^0-9]", "");
        if (digits.startsWith("994") && digits.length() == 12) {
            digits = digits.substring(3);
        } else if (digits.startsWith("0") && digits.length() == 10) {
            digits = digits.substring(1);
        }
        return digits.length() == 9 ? "+994" + digits : raw;
    }
}
