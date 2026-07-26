package com.cars.ai;

import java.util.List;
import java.util.Locale;
import java.util.Set;

/**
 * User-facing rejection messages (AZ primary). Keep in sync with admin reject presets / i18n.
 * Never expose AI / provider names to sellers.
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
            "Təsvirdə mobil nömrə və ya digər əlaqə məlumatı ola bilməz.";

    public static final String CATALOG_REQUIRED =
            "Marka, model və buraxılış ili mütləqdir.";

    public static final String LOCATION_REQUIRED =
            "Şəhər/yer məlumatı tələb olunur.";

    public static final String PHONE_REQUIRED =
            "Əlaqə mobil nömrəsi düzgün qeyd olunmalıdır.";

    public static final String BRAND_MISMATCH =
            "Şəkil və ya video elanda göstərilən marka/modellə uyğun gəlmir.";

    /** Watermark / other-site logos on photos — never name competitor brands. */
    public static final String WATERMARKED_MEDIA =
            "Şəkillərdə digər saytların loqosu və ya su nişanı olmamalıdır. Orijinal şəkillər yükləyin.";

    /**
     * Seller-facing copy when a check needs a human moderator.
     * Never mention AI / providers here.
     */
    public static final String NEEDS_MANUAL_REVIEW =
            "Elan əlavə yoxlamaya göndərildi. Moderator yoxladıqdan sonra yayımlanacaq.";

    // ── Internal / admin event log messages (AI wording OK) ──

    public static final String LOG_AI_CHECK_INCOMPLETE =
            "AI yoxlaması tamamlanmadı — admin növbəsinə göndərildi.";

    public static final String LOG_AI_DISABLED =
            "AI moderasiya söndürülüb — admin növbəsinə göndərildi.";

    public static final String LOG_AI_APPROVED_AWAITING_ADMIN =
            "AI təsdiqlədi — admin yoxlaması gözlənilir (təsdiqlənməmiş istifadəçi).";

    public static final String LOG_VIDEO_UNVERIFIED =
            "Video AI yoxlamasına əlavə edilmədi — REVIEW.";

    public static final String LOG_MEDIA_BLIND_FALLBACK =
            "OpenAI text fallback — media yoxlanılmayıb, REVIEW.";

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

    private static final Set<String> BRAND_CODES = Set.of(
            "BRAND_MISMATCH",
            "MAKE_MISMATCH",
            "MODEL_MISMATCH",
            "VIDEO_MISMATCH",
            "MEDIA_BRAND_MISMATCH"
    );

    private RejectionReasons() {}

    /** Prefer standard content message for policy/safety rejects. Never leak AI wording. */
    public static String forAiReject(List<String> reasonCodes, String modelMessage) {
        if (reasonCodes != null) {
            for (String code : reasonCodes) {
                if (code == null) continue;
                String c = code.toUpperCase(Locale.ROOT);
                if (BRAND_CODES.contains(c) || c.contains("BRAND") || c.contains("MISMATCH")) {
                    return BRAND_MISMATCH;
                }
                if (c.contains("WATERMARK") || c.contains("LOGO") || c.contains("SCREENSHOT")) {
                    return WATERMARKED_MEDIA;
                }
                if (CONTENT_CODES.contains(c) || c.contains("NSFW") || c.contains("PORN")
                        || c.contains("SEXUAL") || c.contains("HATE") || c.contains("SCAM")) {
                    return NONCOMPLIANT_CONTENT;
                }
            }
        }
        if (modelMessage != null && !modelMessage.isBlank()) {
            String lower = modelMessage.toLowerCase(Locale.ROOT);
            if (mentionsAutomation(lower)) {
                return NONCOMPLIANT_CONTENT;
            }
            if (mentionsCompetitorBrand(lower)
                    || lower.contains("su nişan")
                    || lower.contains("watermark")
                    || lower.contains("skrinşot")
                    || lower.contains("screenshot")) {
                return WATERMARKED_MEDIA;
            }
            if (lower.contains("marka") || lower.contains("brand") || lower.contains("uyğun gəlmir")
                    || lower.contains("mismatch")
                    || (lower.contains("lada") && lower.contains("kia"))) {
                return BRAND_MISMATCH;
            }
            if (lower.contains("nsfw") || lower.contains("porn") || lower.contains("seksual")
                    || lower.contains("təhqir") || lower.contains("scam") || lower.contains("saxta")) {
                return NONCOMPLIANT_CONTENT;
            }
            return sanitizeUserFacing(modelMessage.trim());
        }
        return NONCOMPLIANT_CONTENT;
    }

    /** Strip / replace automation or competitor-brand wording before showing reason to a seller. */
    public static String sanitizeUserFacing(String message) {
        if (message == null || message.isBlank()) {
            return NONCOMPLIANT_CONTENT;
        }
        String lower = message.toLowerCase(Locale.ROOT);
        if (mentionsAutomation(lower)) {
            return NONCOMPLIANT_CONTENT;
        }
        if (mentionsCompetitorBrand(lower)) {
            return WATERMARKED_MEDIA;
        }
        return message.trim();
    }

    /** Competitor marketplace names must never appear in seller-facing copy. */
    private static boolean mentionsCompetitorBrand(String lower) {
        return lower.contains("turbo.az")
                || lower.contains("turbo az")
                || lower.contains("azstatic");
    }

    private static boolean mentionsAutomation(String lower) {
        return lower.contains("ai yoxlama")
                || lower.contains("ai moderasiya")
                || lower.contains("aı yoxlama")
                || lower.contains("aı moderasiya")
                || lower.contains("gemini")
                || lower.contains("openai")
                || lower.contains("chatgpt")
                || lower.contains("gpt-")
                || lower.contains("avtomatik yoxlama")
                || lower.contains("avtomatik moderasiya")
                || lower.matches(".*\\bai\\b.*")
                || lower.matches(".*\\baı\\b.*");
    }
}
