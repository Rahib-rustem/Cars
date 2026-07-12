'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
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
  embedded?: boolean;
}

function MakeGrid({
  makes,
  makeId,
  onSelect,
  setQuery,
  setOpen,
}: {
  makes: VehicleMake[];
  makeId: string;
  onSelect: (make: VehicleMake) => void;
  setQuery: (name: string) => void;
  setOpen: (open: boolean) => void;
}) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      {makes.map((make) => {
        const active = make.id === makeId;
        return (
          <motion.button
            key={make.id}
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={() => {
              onSelect(make);
              setQuery(make.name);
              setOpen(false);
            }}
            className={cn(
              'flex items-center gap-2 rounded-lg border-2 px-3 py-2.5 text-left transition-all',
              active
                ? 'border-primary-500 bg-primary-50 shadow-glow'
                : 'border-gray-100 hover:border-primary-200 hover:bg-primary-50/40',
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
          </motion.button>
        );
      })}
    </div>
  );
}

export function MakePicker({ value, makeId, onSelect, error, embedded = false }: Props) {
  const { t } = useI18n();
  const [query, setQuery] = useState(value);
  const [results, setResults] = useState<VehicleMake[]>([]);
  const [popular, setPopular] = useState<VehicleMake[]>([]);
  const [other, setOther] = useState<VehicleMake[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setQuery(value);
  }, [value]);

  useEffect(() => {
    vehicleCatalogApi.groupedMakes()
      .then((res) => {
        setPopular(res.data.popular);
        setOther(res.data.other);
      })
      .catch(() => {
        setPopular([]);
        setOther([]);
      });
  }, []);

  const loadMakes = useCallback(async (q: string) => {
    setLoading(true);
    try {
      const res = await vehicleCatalogApi.searchMakes(q, 100);
      setResults(res.data);
    } catch {
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    if (!query.trim()) return;
    const timer = setTimeout(() => void loadMakes(query), 200);
    return () => clearTimeout(timer);
  }, [query, open, loadMakes]);

  useEffect(() => {
    if (embedded) {
      setOpen(true);
    }
  }, [embedded]);

  useEffect(() => {
    if (!open || embedded) return;
    const onClick = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, [open, embedded]);

  const isSearching = Boolean(query.trim());
  const searchList = isSearching ? results : [];
  const hasBrowseData = popular.length > 0 || other.length > 0;

  return (
    <div ref={rootRef} className="relative flex flex-col gap-1.5">
      {!embedded && (
        <label className="text-sm font-medium text-gray-700">
          {t('car.make')} <span className="text-red-500">*</span>
        </label>
      )}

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
            if (query.trim()) void loadMakes(query);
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
        <div
          className={cn(
            'max-h-96 overflow-y-auto rounded-xl border border-gray-200 bg-white p-3 shadow-xl',
            embedded ? 'relative mt-2' : 'absolute left-0 right-0 top-full z-40 mt-2',
          )}
        >
          {loading && isSearching && searchList.length === 0 ? (
            <p className="py-6 text-center text-sm text-gray-400">{t('common.loading')}</p>
          ) : isSearching && searchList.length === 0 ? (
            <p className="py-6 text-center text-sm text-gray-400">{t('common.noResults')}</p>
          ) : isSearching ? (
            <MakeGrid
              makes={searchList}
              makeId={makeId}
              onSelect={onSelect}
              setQuery={setQuery}
              setOpen={setOpen}
            />
          ) : !hasBrowseData ? (
            <p className="py-6 text-center text-sm text-gray-400">{t('common.loading')}</p>
          ) : (
            <div className="space-y-4">
              {popular.length > 0 && (
                <section>
                  <p className="mb-2 text-xs font-medium uppercase tracking-wide text-gray-400">
                    {t('listing.filters.popularMakes')}
                  </p>
                  <MakeGrid
                    makes={popular}
                    makeId={makeId}
                    onSelect={onSelect}
                    setQuery={setQuery}
                    setOpen={setOpen}
                  />
                </section>
              )}
              {other.length > 0 && (
                <section>
                  <p className="mb-2 text-xs font-medium uppercase tracking-wide text-gray-400">
                    {t('listing.filters.allMakes')}
                  </p>
                  <MakeGrid
                    makes={other}
                    makeId={makeId}
                    onSelect={onSelect}
                    setQuery={setQuery}
                    setOpen={setOpen}
                  />
                </section>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
