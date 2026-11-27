'use client';

import { useCallback } from 'react';
import { loadCities } from '../api/citiesApi';
import type { ListingFormHttp } from '../api/http';

/**
 * A stable city loader for `CitySelect` / the city grid, bound to a client and locale.
 *
 * @param http - The app's configured client.
 * @param locale - The current UI locale.
 * @returns `(search) => Promise<City[]>`; identity changes only when the client or locale does.
 *
 * @example
 * const load = useLoadCitiesWith(apiClient, locale);
 * <CitySelect loadCities={load} … />
 */
export function useLoadCitiesWith(http: ListingFormHttp, locale: string) {
  return useCallback((search: string) => loadCities(http, locale, search), [http, locale]);
}
