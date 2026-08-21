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
            - Maximum 25 photos for a normal listing.
            - Photos must show the REAL car for sale: sharp enough, well lit, no heavy blur.
            - Hard REJECT (code SCREENSHOT): screenshots of other sites/apps, phone screen captures,
              listing pages from other marketplaces, status-bar UI chrome.
              Never name other marketplace brands in messageAz — say "digər sayt" only.
            - New uploads must be original and watermark-free. The request separately identifies
              unchanged photos previously watermarked by this backend; only those may contain
              the diagonal "Avtoline.az" tiled mark.
            - Hard REJECT (code WATERMARK / LOGO): heavy decorative frames, collages with borders,
              any OTHER platform's logo or watermark (e.g. turbo.az, bazaraz, avto.az, or any site
              other than Avtoline), phone numbers written on photos.
            - Hard REJECT (code UNRELATED): non-car photos (people-only, memes, documents-only,
              landscapes without the vehicle, random objects, interiors of houses, etc.).
            - Hard REJECT (code FAKE_PHOTOS): synthetic/AI-generated cars, stock photos that are
              clearly not the listed vehicle.
            - REJECT: stickers/smileys used to hide plate numbers or people (rule 2.5).
            - Severely blurry photos where the car cannot be identified → REJECT (not APPROVE).
              Only use REVIEW when blur is mild and make/model is still readable.

            VIDEO (when present)
            - Optional — at most 1 video per listing.
            - Must show the same real car for sale; no ad overlays / third-party logos.
            - Hard REJECT: screenshots/screen recordings of other listings, unrelated clips,
              memes, NSFW / sexual / adult content, videos that do not show a car.
            - Blurry video where the vehicle cannot be identified → REJECT or REVIEW (never APPROVE).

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
            - Do NOT APPROVE when you cannot verify a real car in media.
            - Never mention AI, Gemini, OpenAI, or automation in messageAz.
            """;
}
