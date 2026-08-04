package com.cars.car;

/** Matches the frontend's obfuscatePhone() exactly (ContactSellerSection.tsx /
 * InquiryChatPanel.tsx) so a masked number looks identical whether it was ever masked
 * client-side (legacy) or server-side (current) — same algorithm, just moved to the only
 * place that can actually keep the real value from ever reaching an anonymous scraper. */
public final class PhoneMask {

    private PhoneMask() {
    }

    public static String mask(String phone) {
        if (phone == null) {
            return null;
        }
        if (phone.length() <= 6) {
            return "••••••";
        }
        int dots = Math.max(phone.length() - 7, 3);
        return phone.substring(0, 4) + "•".repeat(dots) + phone.substring(phone.length() - 3);
    }
}
