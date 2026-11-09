/**
 * Public showroom / avtosalon program (catalog, onboarding, Salon/Official UX).
 * Re-enabled 2026-08-09 — product decision to launch the Salon/Avtosalon surface.
 */
export const PUBLIC_SHOWROOM_PROGRAM_ENABLED = true;

/**
 * By-order listings (“Sifarişlə”). Re-enabled 2026-08-09 together with the
 * showroom / Avtosalon program. Needs the matching backend flag too:
 * `ORDER_LISTINGS_ENABLED=true` in the backend's env (Spring property
 * `app.product.order-listings-enabled`) — requires a backend restart to take effect.
 */
export const PUBLIC_ORDER_LISTINGS_ENABLED = true;

/**
 * Buyer/seller-facing AI marketing & tools (price analysis, smart search, AI suggestions UI).
 * Keep false until product wants to surface AI to users. Backend moderation may still run.
 */
export const PUBLIC_AI_FEATURES_ENABLED = false;

/**
 * Telegram (OTP delivery + account linking). Off 2026-10-24 → back on 2026-11-09 (owner). The OTP
 * screen's link also needs NEXT_PUBLIC_TELEGRAM_BOT_USERNAME; the backend needs TELEGRAM_BOT_TOKEN
 * (TELEGRAM_WEBHOOK_SECRET optional — see application.properties).
 */
export const PUBLIC_TELEGRAM_ENABLED = true;
