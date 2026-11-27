'use client';

import { catalogApiFor, type CatalogApi } from '../api/catalogApi';
import { mediaApiFor, type MediaApi } from '../api/mediaApi';
import { useLoadCitiesWith } from '../cities/useLoadCities';
import { useListingFormEnv } from '../env/ListingFormEnv';
import { useMediaUploadWith } from '../media/useMediaUpload';

/**
 * The catalog calls on the app's client — the same instance the app's own code uses.
 *
 * @returns The {@link CatalogApi} for `env.http`.
 *
 * @example
 * const catalog = useCatalogApi();
 * useEffect(() => { void catalog.groupedMakes().then((r) => setMakes(r.data)); }, [catalog]);
 */
export function useCatalogApi(): CatalogApi {
  return catalogApiFor(useListingFormEnv().http);
}

/**
 * The media upload calls on the app's client.
 *
 * @returns The {@link MediaApi} for `env.http`.
 *
 * @example
 * const { uploadListingPhoto, discardUpload } = useMediaApi();
 */
export function useMediaApi(): MediaApi {
  return mediaApiFor(useListingFormEnv().http);
}

/**
 * Upload state for the media step on the app's client — see `useMediaUploadWith`.
 *
 * @param resolveError - Turns an upload failure into the message kept in `error`.
 * @returns `uploading`, `progress`, `error`, `uploadImages`, `uploadVideo`, `clearError`, `setError`.
 *
 * @example
 * const { uploadVideo, error } = useMediaUpload((e) => resolveMediaUploadErrorMessage(e, fallback, t));
 */
export function useMediaUpload(resolveError?: (err: unknown) => string) {
  return useMediaUploadWith(useMediaApi(), resolveError);
}

/**
 * City loader on the app's client and current locale — see `loadCities`.
 *
 * @returns `(search) => Promise<City[]>`.
 *
 * @example
 * <CitySelect loadCities={useLoadCities()} … />
 */
export function useLoadCities() {
  const { http, locale } = useListingFormEnv();
  return useLoadCitiesWith(http, locale);
}
