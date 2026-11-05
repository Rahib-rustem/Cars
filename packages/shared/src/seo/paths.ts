/**
 * Public URL paths — Azerbaijani segments for SEO (canonical).
 * Keep in sync with apps/public next.config redirects/rewrites + backend SeoService.
 */

/** Catalog / listing collection */
export const PATH_CATALOG = '/elanlar';

/** Create listing (noindex) */
export const PATH_LISTING_CREATE = `${PATH_CATALOG}/yarat`;

/** Hub segment names under catalog */
export const PATH_HUB_MAKE = 'marka';
export const PATH_HUB_CITY = 'sheher';

export function listingPath(slug: string): string {
  return `${PATH_CATALOG}/${slug}`;
}

export function catalogPath(query?: string): string {
  if (!query) return PATH_CATALOG;
  return query.startsWith('?') ? `${PATH_CATALOG}${query}` : `${PATH_CATALOG}?${query}`;
}

/** Info / legal — AZ canonical paths */
export const PATH_ABOUT = '/haqqimizda';
export const PATH_CONTACT = '/elaqe';
export const PATH_FAQ = '/komek/tez-tez-verilen-suallar';
export const PATH_SAFETY = '/komek/alici-tehlukesizliyi';
export const PATH_DEALERS_HELP = '/komek/avtosalonlar';
export const PATH_TERMS = '/sehifeler/istifade-shertleri';
export const PATH_PRIVACY = '/sehifeler/mexfilik';
export const PATH_RULES = '/sehifeler/qaydalar';
export const PATH_LAW = '/sehifeler/qanunlar';
export const PATH_ORDER_TIPS = '/sehifeler/sifarish-meslehetleri';
export const PATH_COOKIES = '/huquqi/kukiler';
export const PATH_RESOURCES = '/sehifeler/resurslar';
/**
 * Public import-duty calculator (State Customs Committee API) + "bringing a car in" guide.
 * Under /sehifeler like the other info pages: a single top-level segment would be caught by
 * app/[indexNowKey]/route.ts and would miss isPublicLocalePath's en/ru handling.
 */
export const PATH_CUSTOMS_CALCULATOR = '/sehifeler/gomruk-kalkulyatoru';
export const PATH_BLOG = '/bloq';
export const PATH_SEARCH = '/axtaris';

export function blogPostPath(slug: string): string {
  return `${PATH_BLOG}/${slug}`;
}

/** Showroom (paused) */
export const PATH_SHOWROOMS = '/avtosalonlar';
