import type { City } from '@cars/types';

export interface FetchCitiesOptions {
  locale?: string;
  headers?: HeadersInit;
}

/** Load cities from GET /api/cities (shared across admin + public apps). */
export async function fetchCities(
  apiBaseUrl: string,
  search = '',
  options: FetchCitiesOptions = {},
): Promise<City[]> {
  const params = new URLSearchParams();
  if (search.trim()) params.set('search', search.trim());

  const base = apiBaseUrl.replace(/\/$/, '');
  const apiRoot = base.endsWith('/api') ? base : `${base}/api`;
  const url = `${apiRoot}/cities${params.toString() ? `?${params.toString()}` : ''}`;

  const response = await fetch(url, {
    headers: {
      Accept: 'application/json',
      'Accept-Language': options.locale ?? 'az',
      ...options.headers,
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to load cities (${response.status})`);
  }

  return response.json() as Promise<City[]>;
}
