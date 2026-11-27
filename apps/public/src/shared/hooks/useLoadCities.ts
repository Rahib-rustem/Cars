'use client';

import { useLoadCitiesWith } from '@cars/listing-form';
import { useI18n } from '@/shared/contexts/I18nContext';
import { apiClient } from '@/shared/libs/api';

/** Test hook: forget cached lists. */
export { resetCitiesCache } from '@cars/listing-form/api';

/**
 * Stable loader for city pickers — backed by GET /api/cities via apiClient. The code (one full-list
 * request per locale, shared by every picker) lives in `@cars/listing-form`, which the
 * create-listing city grid uses too.
 */
export function useLoadCities() {
  const { locale } = useI18n();
  return useLoadCitiesWith(apiClient, locale);
}
