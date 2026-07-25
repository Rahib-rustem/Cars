import type { Locale } from '../i18n/runtime';
import { DEFAULT_LOCALE, SUPPORTED_LOCALES } from '../i18n/runtime';
import { absoluteUrl } from './site';

export const LOCALE_HEADER = 'x-avtoline-locale';

const LOCALE_SET = new Set<string>(SUPPORTED_LOCALES);

/** True when the first path segment is az|en|ru. */
export function isLocalePrefix(segment: string | undefined | null): segment is Locale {
  return Boolean(segment && LOCALE_SET.has(segment));
}

/**
 * Strip leading /az|/en|/ru from a pathname.
 * Returns path always starting with `/` (never empty — uses `/`).
 */
export function stripLocalePrefix(pathname: string): { locale: Locale | null; path: string } {
  const raw = pathname.startsWith('/') ? pathname : `/${pathname}`;
  const parts = raw.split('/');
  // ["", "en", "elanlar", ...]
  const maybe = parts[1];
  if (isLocalePrefix(maybe)) {
    const rest = '/' + parts.slice(2).join('/');
    return { locale: maybe, path: rest === '/' ? '/' : rest.replace(/\/$/, '') || '/' };
  }
  return { locale: null, path: raw === '/' ? '/' : raw.replace(/\/$/, '') || '/' };
}

/**
 * Public SEO paths that participate in locale URL rules.
 * (Private surfaces — dashboard, account, auth — stay cookie-only.)
 */
export function isPublicLocalePath(pathWithoutLocale: string): boolean {
  if (pathWithoutLocale === '/') return true;
  // Canonical public segments only (AZ). Legacy EN URLs (/cars, /about, …)
  // are 301'd in next.config — do not treat them as locale-prefixed paths.
  return (
    pathWithoutLocale.startsWith('/elanlar') ||
    pathWithoutLocale.startsWith('/haqqimizda') ||
    pathWithoutLocale.startsWith('/elaqe') ||
    pathWithoutLocale.startsWith('/komek') ||
    pathWithoutLocale.startsWith('/sehifeler') ||
    pathWithoutLocale.startsWith('/huquqi') ||
    pathWithoutLocale.startsWith('/avtosalonlar')
  );
}

/**
 * Build a public URL for a locale:
 * - AZ (default) and homepage → no prefix (`/elaqe`, `/`)
 * - EN/RU on concrete paths → `/en/elaqe`, `/ru/elanlar`
 */
export function withLocale(locale: Locale, path: string = '/'): string {
  const { path: clean } = stripLocalePrefix(path);
  if (clean === '/') return '/';
  if (locale === DEFAULT_LOCALE) return clean;
  return `/${locale}${clean.startsWith('/') ? clean : `/${clean}`}`;
}

/** Swap locale in a public path (search preserved). Private paths unchanged. */
export function replaceLocaleInPath(
  pathname: string,
  nextLocale: Locale,
  search: string = '',
): string {
  const { path } = stripLocalePrefix(pathname);
  const base = withLocale(nextLocale, path);
  if (!search) return base;
  return `${base}${search.startsWith('?') ? search : `?${search}`}`;
}

/** Absolute hreflang map for a locale-less path (e.g. `/elanlar/toyota-1`). */
export function hreflangLanguages(pathWithoutLocale: string): Record<string, string> {
  const { path } = stripLocalePrefix(pathWithoutLocale);
  const languages: Record<string, string> = {};
  for (const locale of SUPPORTED_LOCALES) {
    languages[locale] = absoluteUrl(withLocale(locale, path));
  }
  languages['x-default'] = absoluteUrl(withLocale(DEFAULT_LOCALE, path));
  return languages;
}

export function resolveLocale(
  candidate: string | null | undefined,
  fallback: Locale = DEFAULT_LOCALE,
): Locale {
  if (candidate && isLocalePrefix(candidate)) return candidate;
  return fallback;
}
