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
export const SITE_LOCALE = 'az_AZ';
export const SITE_LANGUAGE = 'az';

/** Public support inbox (shown in footer / contact). */
export const SITE_SUPPORT_EMAIL = 'support.avtoline@gmail.com';

/** Build absolute URL from a path segment */
export function absoluteUrl(path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${getSiteUrl()}${normalized}`;
}
