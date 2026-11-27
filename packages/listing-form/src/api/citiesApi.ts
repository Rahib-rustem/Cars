import type { City } from '@cars/types';
import type { ListingFormHttp } from './http';

/**
 * The full city list per client and locale, shared by every picker on the page. The home page
 * mounts several filter fields that each loaded it on their own — /api/cities went out 4× per
 * visit (2026-10-21). One request per locale now; a failed one is dropped so the next call
 * retries. Moved from apps/public/src/shared/hooks/useLoadCities.ts (2026-11-25), logic unchanged.
 */
const fullListByHttp = new Map<ListingFormHttp, Map<string, Promise<City[]>>>();

/**
 * Forgets every cached full list (tests).
 *
 * @example
 * beforeEach(() => resetCitiesCache());
 */
export function resetCitiesCache(): void {
  fullListByHttp.clear();
}

/**
 * Loads cities for a picker: a search always asks the server, the full list is fetched once per
 * client and locale.
 *
 * @param http - The app's configured client.
 * @param locale - Sent as `Accept-Language`; the server answers with names in that language.
 * @param search - What the user typed; blank means the full list.
 * @returns The cities, as GET /cities returns them.
 *
 * @example
 * await loadCities(apiClient, 'az', '');    // GET /cities — cached
 * await loadCities(apiClient, 'az', 'Bak'); // GET /cities?search=Bak — every time
 */
export function loadCities(http: ListingFormHttp, locale: string, search: string): Promise<City[]> {
  const trimmed = search.trim();
  if (trimmed) {
    return http
      .get<City[]>('/cities', {
        params: { search: trimmed },
        headers: { 'Accept-Language': locale },
      })
      .then((res) => res.data);
  }
  let byLocale = fullListByHttp.get(http);
  if (!byLocale) {
    byLocale = new Map();
    fullListByHttp.set(http, byLocale);
  }
  let list = byLocale.get(locale);
  if (!list) {
    list = http
      .get<City[]>('/cities', { headers: { 'Accept-Language': locale } })
      .then((res) => res.data);
    byLocale.set(locale, list);
    const cache = byLocale;
    list.catch(() => cache.delete(locale));
  }
  return list;
}
