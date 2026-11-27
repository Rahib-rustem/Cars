'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { City } from '@cars/types';
import { Button, ChipGridSkeleton, Input, cn } from '@/design-system';
import { CheckIcon, ChevronDownIcon, LocationIcon, SearchIcon } from '@cars/ui/icons';
import { useDismissOnOutside } from '@cars/ui/hooks/useDismissOnOutside';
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
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [cities, setCities] = useState<City[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [query, setQuery] = useState('');

  useDismissOnOutside(open, rootRef, () => setOpen(false));

  const fetchCities = useCallback(async (search: string) => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await loadCities(search);
      setCities(data);
    } catch (err) {
      // Before 2026-11-26 the cause was dropped and the message had no way out but closing the
      // picker; an aborted /api/cities left a dealer's form stuck on «Şəhər» (e2e B1).
      console.error('[city-picker] loading cities failed', err);
      setCities([]);
      setLoadError(t('admin.cars.citiesLoadError'));
    } finally {
      setLoading(false);
    }
  }, [loadCities, t]);

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => void fetchCities(query), query.trim() ? 300 : 0);
    return () => window.clearTimeout(timer);
  }, [open, query, fetchCities]);

  const popularCities = useMemo(
    () => POPULAR_CITIES
      .map((name) => cities.find((city) => city.name === name))
      .filter((city): city is City => Boolean(city)),
    [cities],
  );

  function selectCity(name: string) {
    onChange(name);
    setOpen(false);
    setQuery('');
  }

  function renderCityButton(city: City) {
    const active = value === city.name;
    return (
      <Button
        key={city.id}
        type="button"
        variant="ghost"
        aria-pressed={active}
        onClick={() => selectCity(city.name)}
        className={cn(
          'h-auto justify-start gap-2 rounded-xl border-2 px-3 py-2.5 text-left font-normal shadow-none',
          active
            ? 'border-primary-500 bg-primary-50 shadow-sm hover:bg-primary-50'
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
      </Button>
    );
  }

  return (
    <div ref={rootRef} className="flex flex-col gap-1.5">
      <Button
        type="button"
        variant="ghost"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-invalid={Boolean(error) || undefined}
        className={cn(
          'h-11 w-full justify-start gap-2 rounded-xl border bg-white px-3 text-left font-normal shadow-none',
          open
            ? 'border-primary-500 ring-2 ring-primary-500/20'
            : 'border-gray-200 hover:border-primary-300',
        )}
      >
        <LocationIcon size={16} className="shrink-0 text-gray-400" />
        <span className={cn('min-w-0 flex-1 truncate', value ? 'font-medium text-gray-900' : 'text-gray-400')}>
          {value || t('admin.dealers.selectCity')}
        </span>
        <ChevronDownIcon
          size={16}
          className={cn('shrink-0 text-gray-400 transition-transform duration-200', open && 'rotate-180')}
        />
      </Button>
      {error ? (
        <p role="alert" className="text-xs text-red-600">
          {error}
        </p>
      ) : null}

      {open && (
        <div className="mt-1.5 flex flex-col gap-3 rounded-xl border border-gray-200 bg-gray-50/50 p-3">
          <Input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('action.search')}
            autoFocus
            leftIcon={<SearchIcon size={16} />}
            className="h-10 rounded-lg"
          />

          {loading && (
            <ChipGridSkeleton count={12} className="grid-cols-2 sm:grid-cols-3" />
          )}

          {!loading && loadError && (
            <div
              role="alert"
              className="flex flex-col items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 sm:flex-row sm:items-center sm:justify-between"
            >
              <p className="text-sm text-red-700">{loadError}</p>
              <Button type="button" variant="secondary" size="sm" onClick={() => void fetchCities(query)}>
                {t('action.retry')}
              </Button>
            </div>
          )}

          {!loading && !loadError && (
            <>
              {!query.trim() && popularCities.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {popularCities.map((city) => {
                    const active = value === city.name;
                    return (
                      <Button
                        key={city.id}
                        type="button"
                        variant="ghost"
                        aria-pressed={active}
                        onClick={() => selectCity(city.name)}
                        className={cn(
                          'h-auto rounded-full border px-3 py-1.5 text-sm font-medium shadow-none',
                          active
                            ? 'border-primary-500 bg-primary-50 text-primary-700 hover:bg-primary-50'
                            : 'border-gray-200 bg-white text-gray-700 hover:border-primary-200',
                        )}
                      >
                        {city.name}
                      </Button>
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
        </div>
      )}
    </div>
  );
}
