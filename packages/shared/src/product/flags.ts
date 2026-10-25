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
 * Telegram (OTP delivery + account linking). Off since 2026-10-24 — the webhook does not
 * authenticate Telegram's calls. Needs the backend `app.telegram.enabled` (TELEGRAM_ENABLED)
 * too; the backend answers the webhook with 404 and never sends to Telegram while it is off.
 */
export const PUBLIC_TELEGRAM_ENABLED = false;
