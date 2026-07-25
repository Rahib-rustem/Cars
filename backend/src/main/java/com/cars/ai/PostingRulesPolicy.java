package com.cars.ai;

/**
 * Canonical Avtoline posting-rules checklist for auto-moderation prompts.
 * Keep in sync with public /sehifeler/qaydalar (CMS posting-rules page).
 */
final class PostingRulesPolicy {

    private PostingRulesPolicy() {}

    /**
     * Injected into Gemini / OpenAI policy prompts. Decisions must follow these rules;
     * violations → REJECT (or REVIEW only when media evidence is genuinely unclear).
     */
    static final String CHECKLIST = """
            Avtoline posting rules (/sehifeler/qaydalar) — enforce strictly:

            PHOTOS
            - Minimum 3 photos required. Prefer front + rear + interior (cabin).
              Damaged cars may omit a clear cabin shot, but still need ≥3 photos.
            - Maximum 20 photos for a normal listing.
            - Photos must show the real car for sale: sharp enough, well lit.
            - REJECT: screenshots of other sites, heavy frames/watermarks, other-platform logos,
              phone numbers written on photos, synthetic/fake car images, unrelated stock photos.
            - REJECT: stickers/smileys used to hide plate numbers or people (rule 2.5).
            - If damage/accident is visible, the listing must disclose it (description or condition).

            VIDEO (when present)
            - Must show the same real car; no ad overlays / third-party logos.
            - REJECT NSFW / sexual / adult video content.

            PRICE
            - Price field must be the FULL sale price.
            - REJECT deposit-only / "ilkin ödəniş" / down-payment-as-price / misleading amounts.

            DESCRIPTION & SPECS
            - Make, model, year, mileage, fuel, transmission must match the vehicle in media.
            - REJECT brand/model mismatch between declared fields and photos/video (BRAND_MISMATCH).
            - REJECT contact info in description (phone, WhatsApp, Instagram, other site URLs).
            - REJECT insults, hate, ads, scam/phishing language.
            - REJECT when description clearly contradicts the form fields.

            GENERAL
            - REJECT non-vehicle spam, stolen-vehicle signals, fake documents.
            - Do NOT APPROVE when you cannot verify the car in media.
            - Never mention AI, Gemini, OpenAI, or automation in messageAz.
            """;
}
