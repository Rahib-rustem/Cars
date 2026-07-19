package com.cars.ai;

import java.util.List;
import java.util.Locale;
import java.util.Set;

/**
 * User-facing rejection messages (AZ primary). Keep in sync with admin reject presets / i18n.
 */
public final class RejectionReasons {

    public static final String NONCOMPLIANT_CONTENT =
            "Tələblərə uyğun olmayan kontent paylaşımı";

    public static final String MIN_PHOTOS =
            "Elanda minimum 3 şəkil olmalıdır (ön, arxa və salon).";

    public static final String MAX_PHOTOS =
            "Elanda şəkillərin maksimal sayı keçilib.";

    public static final String PRICE_FULL =
            "Qiymət sahəsində avtomobilin tam satış qiyməti göstərilməlidir.";

    public static final String DESCRIPTION_CONTACT =
            "Təsvirdə telefon və ya digər əlaqə məlumatı ola bilməz.";

    public static final String CATALOG_REQUIRED =
            "Marka, model və buraxılış ili mütləqdir.";

    public static final String LOCATION_REQUIRED =
            "Şəhər/yer məlumatı tələb olunur.";

    public static final String PHONE_REQUIRED =
            "Əlaqə telefonu düzgün qeyd olunmalıdır.";

    private static final Set<String> CONTENT_CODES = Set.of(
            "SAFETY_FLAGGED",
            "NSFW",
            "PORNOGRAPHIC",
            "HATE",
            "SCAM",
            "STOLEN",
            "FAKE_PHOTOS",
            "SCREENSHOT",
            "WATERMARK",
            "AI_GENERATED",
            "CONTACT_IN_MEDIA",
            "LOGO",
            "UNRELATED",
            "POLICY_VIOLATION"
    );

    private RejectionReasons() {}

    /** Prefer standard content message for policy/safety rejects. */
    public static String forAiReject(List<String> reasonCodes, String modelMessage) {
        if (reasonCodes != null) {
            for (String code : reasonCodes) {
                if (code == null) continue;
                String c = code.toUpperCase(Locale.ROOT);
                if (CONTENT_CODES.contains(c) || c.contains("NSFW") || c.contains("PORN")
                        || c.contains("SEXUAL") || c.contains("HATE") || c.contains("SCAM")) {
                    return NONCOMPLIANT_CONTENT;
                }
            }
        }
        if (modelMessage != null && !modelMessage.isBlank()) {
            String lower = modelMessage.toLowerCase(Locale.ROOT);
            if (lower.contains("nsfw") || lower.contains("porn") || lower.contains("seksual")
                    || lower.contains("təhqir") || lower.contains("scam") || lower.contains("saxta")) {
                return NONCOMPLIANT_CONTENT;
            }
            return modelMessage.trim();
        }
        return NONCOMPLIANT_CONTENT;
    }
}
