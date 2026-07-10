'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { VehicleMake } from '@cars/types';
import { cn } from '@/design-system';
import { CarIcon } from '@cars/ui/icons';
import { useI18n } from '@/shared/contexts/I18nContext';
import { vehicleCatalogApi } from '../../services/vehicleCatalogApi';

interface Props {
  value: string;
  makeId: string;
  onSelect: (make: VehicleMake) => void;
  error?: string;
}

export function MakePicker({ value, makeId, onSelect, error }: Props) {
  const { t } = useI18n();
  const [query, setQuery] = useState(value);
  const [results, setResults] = useState<VehicleMake[]>([]);
  const [popular, setPopular] = useState<VehicleMake[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setQuery(value);
  }, [value]);

  useEffect(() => {
    vehicleCatalogApi.popularMakes().then((res) => setPopular(res.data)).catch(() => setPopular([]));
  }, []);

  const loadMakes = useCallback(async (q: string) => {
    setLoading(true);
    try {
      const res = await vehicleCatalogApi.searchMakes(q, 24);
      setResults(res.data);
    } catch {
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(() => void loadMakes(query), 200);
    return () => clearTimeout(timer);
  }, [query, open, loadMakes]);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, [open]);

  const displayList = query.trim() ? results : (results.length ? results : popular);

  return (
    <div ref={rootRef} className="relative flex flex-col gap-1.5">
      <label className="text-sm font-medium text-gray-700">
        {t('car.make')} <span className="text-red-500">*</span>
      </label>

      <div className="relative">
        <input
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => {
            setOpen(true);
            void loadMakes(query);
          }}
          placeholder={t('listing.make.search')}
          className={cn(
            'h-11 w-full rounded-xl border bg-white px-4 text-sm text-gray-900 placeholder:text-gray-400',
            'focus:border-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-600/20',
            error ? 'border-red-400' : 'border-gray-200',
          )}
        />
        {makeId && value && (
          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-green-600">
            ✓
          </span>
        )}
      </div>

      {error && <p className="text-xs text-red-600">{error}</p>}

      {open && (
        <div className="absolute left-0 right-0 top-full z-40 mt-2 max-h-80 overflow-y-auto rounded-xl border border-gray-200 bg-white p-3 shadow-xl">
          {!query.trim() && popular.length > 0 && (
            <p className="mb-2 text-xs font-medium uppercase tracking-wide text-gray-400">
              {t('listing.filters.popularMakes')}
            </p>
          )}

          {loading && displayList.length === 0 ? (
            <p className="py-6 text-center text-sm text-gray-400">{t('common.loading')}</p>
          ) : displayList.length === 0 ? (
            <p className="py-6 text-center text-sm text-gray-400">{t('common.noResults')}</p>
          ) : (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {displayList.map((make) => {
                const active = make.id === makeId;
                return (
                  <button
                    key={make.id}
                    type="button"
                    onClick={() => {
                      onSelect(make);
                      setQuery(make.name);
                      setOpen(false);
                    }}
                    className={cn(
                      'flex items-center gap-2 rounded-lg border px-3 py-2.5 text-left transition-colors',
                      active
                        ? 'border-primary-600 bg-primary-50'
                        : 'border-gray-100 hover:border-gray-200 hover:bg-gray-50',
                    )}
                  >
                    {make.logoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={make.logoUrl}
                        alt=""
                        className="h-7 w-7 shrink-0 rounded object-contain"
                      />
                    ) : (
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded bg-gray-100 text-gray-400">
                        <CarIcon size={14} />
                      </span>
                    )}
                    <span className="min-w-0 truncate text-sm font-medium text-gray-900">{make.name}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
