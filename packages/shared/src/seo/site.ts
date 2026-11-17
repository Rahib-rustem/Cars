/** Central site configuration for SEO — single source of truth */

const DEFAULT_SITE_URL = 'https://avtoline.az';

/** Public site origin (no trailing slash). Override via NEXT_PUBLIC_SITE_URL */
export function getSiteUrl(): string {
  const fromEnv =
    typeof process !== 'undefined'
      ? process.env.NEXT_PUBLIC_SITE_URL
      : undefined;
  return (fromEnv ?? DEFAULT_SITE_URL).replace(/\/$/, '');
}

export const SITE_NAME = 'Avtoline';
/** Brand dark of the icon set (scripts/brand/generate-brand-assets.cjs): PWA splash, title bar, theme-color. */
export const SITE_THEME_COLOR = '#191919';
/** WebSite.alternateName — the other name people use for the site. */
export const SITE_ALTERNATE_NAME = 'Avtoline.az';
export const SITE_LOCALE = 'az_AZ';
export const SITE_LANGUAGE = 'az';

/** Public support inbox (shown in footer / contact). */
export const SITE_SUPPORT_EMAIL = 'support@avtoline.az';

/** Listing report / abuse inbox (used by the "report a listing" flow). */
export const SITE_COMPLAINTS_EMAIL = 'complaints@avtoline.az';

/** Dealer business inquiries (shown in footer + dealers-help page). */
export const SITE_BUSINESS_EMAIL = 'businesses@avtoline.az';

/** Build absolute URL from a path segment */
export function absoluteUrl(path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${getSiteUrl()}${normalized}`;
}

/** Default social preview (1200×630) under apps/public/public */
export const DEFAULT_OG_IMAGE_PATH = '/og-default.jpg';

export function defaultOgImage(alt: string = SITE_NAME) {
  return {
    url: absoluteUrl(DEFAULT_OG_IMAGE_PATH),
    width: 1200,
    height: 630,
    alt,
  };
}
