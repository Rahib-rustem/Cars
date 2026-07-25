import type { Locale } from '@cars/shared/i18n/runtime';
import { withLocale } from '@cars/shared/seo/localeUrl';

/** Localize an internal href (AZ/home unprefixed; en|ru prefix on concrete paths). */
export function localizeHref(locale: Locale, href: string): string {
  if (!href || href.startsWith('http://') || href.startsWith('https://') || href.startsWith('mailto:')) {
    return href;
  }
  const [pathPart, query = ''] = href.split('?');
  const hashIdx = pathPart.indexOf('#');
  const path = hashIdx >= 0 ? pathPart.slice(0, hashIdx) : pathPart;
  const hash = hashIdx >= 0 ? pathPart.slice(hashIdx) : '';
  const localized = withLocale(locale, path || '/');
  const q = query ? `?${query}` : '';
  return `${localized}${q}${hash}`;
}
