'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import type { City } from '@cars/types';
import { cn, Spinner } from '@/design-system';
import { CheckIcon, LocationIcon, SearchIcon } from '@cars/ui/icons';
import { useI18n } from '@/shared/contexts/I18nContext';
import { useLoadCities } from '@/shared/hooks/useLoadCities';
import { POPULAR_CITIES } from '@/modules/cars/components/carFilterUtils';

interface Props {
  value: string;
  onChange: (city: string) => void;
  error?: string;
}

export function CityGridPicker({ value, onChange, error }: Props) {
  const { t } = useI18n();
  const loadCities = useLoadCities();
  const [cities, setCities] = useState<City[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [query, setQuery] = useState('');

  const fetchCities = useCallback(async (search: string) => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await loadCities(search);
      setCities(data);
    } catch {
      setCities([]);
      setLoadError(t('admin.cars.citiesLoadError'));
    } finally {
      setLoading(false);
    }
  }, [loadCities, t]);

  useEffect(() => {
    const timer = window.setTimeout(() => void fetchCities(query), query.trim() ? 300 : 0);
    return () => window.clearTimeout(timer);
  }, [query, fetchCities]);

  const popularCities = useMemo(
    () => POPULAR_CITIES
      .map((name) => cities.find((city) => city.name === name))
      .filter((city): city is City => Boolean(city)),
    [cities],
  );

  function renderCityButton(city: City) {
    const active = value === city.name;
    return (
      <button
        key={city.id}
        type="button"
        onClick={() => onChange(city.name)}
        className={cn(
          'flex items-center gap-2 rounded-xl border-2 px-3 py-2.5 text-left text-sm transition-colors',
          active
            ? 'border-primary-500 bg-primary-50 shadow-sm'
            : 'border-gray-100 hover:border-primary-200 hover:bg-primary-50/40',
        )}
      >
        <span className="shrink-0 text-gray-400">
          <LocationIcon size={16} />
        </span>
        <span className="min-w-0 flex-1 truncate font-medium text-gray-900">{city.name}</span>
        {active && (
          <span className="shrink-0 text-primary-600">
            <CheckIcon size={14} />
          </span>
        )}
      </button>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="relative">
        <SearchIcon
          size={16}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
        />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t('action.search')}
          className="h-10 w-full rounded-lg border border-gray-200 bg-white pl-9 pr-3 text-sm focus:border-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-600"
        />
      </div>

      {loading && (
        <div className="flex items-center justify-center gap-2 py-8 text-sm text-gray-500">
          <Spinner className="h-4 w-4" />
          <span>{t('common.loading')}</span>
        </div>
      )}

      {!loading && loadError && (
        <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {loadError}
        </p>
      )}

      {!loading && !loadError && (
        <>
          {!query.trim() && popularCities.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {popularCities.map((city) => {
                const active = value === city.name;
                return (
                  <button
                    key={city.id}
                    type="button"
                    onClick={() => onChange(city.name)}
                    className={cn(
                      'rounded-full border px-3 py-1.5 text-sm font-medium transition',
                      active
                        ? 'border-primary-300 bg-primary-50 text-primary-700'
                        : 'border-gray-200 bg-white text-gray-700 hover:border-primary-200',
                    )}
                  >
                    {city.name}
                  </button>
                );
              })}
            </div>
          )}

          {cities.length === 0 ? (
            <p className="py-6 text-center text-sm text-gray-500">{t('common.noResults')}</p>
          ) : (
            <div className="grid max-h-60 grid-cols-2 gap-2 overflow-y-auto sm:grid-cols-3">
              {cities.map(renderCityButton)}
            </div>
          )}
        </>
      )}

      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
