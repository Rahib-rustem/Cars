import { cookies, headers } from 'next/headers';
import { DEFAULT_LOCALE, SUPPORTED_LOCALES, type Locale } from '@cars/shared/i18n';
import { LOCALE_HEADER, resolveLocale } from '@cars/shared/seo/localeUrl';

/**
 * Resolve request locale:
 * 1) middleware `x-avtoline-locale` (URL prefix — SEO source of truth)
 * 2) `locale` cookie
 * 3) default `az`
 */
export async function getLocale(): Promise<Locale> {
  const headerStore = await headers();
  const fromMw = headerStore.get(LOCALE_HEADER);
  if (fromMw && (SUPPORTED_LOCALES as readonly string[]).includes(fromMw)) {
    return fromMw as Locale;
  }

  const cookieStore = await cookies();
  return resolveLocale(cookieStore.get('locale')?.value, DEFAULT_LOCALE);
}
