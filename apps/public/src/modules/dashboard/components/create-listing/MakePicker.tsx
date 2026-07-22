'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { VehicleMake } from '@cars/types';
import { Button, cn, ChipGridSkeleton } from '@/design-system';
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
}: {
  makes: VehicleMake[];
  makeId: string;
  onSelect: (make: VehicleMake) => void;
}) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
      {makes.map((make) => {
        const active = make.id === makeId;
        return (
          <Button
            key={make.id}
            type="button"
            variant="ghost"
            onClick={() => onSelect(make)}
            className={cn(
              'h-auto justify-start gap-2 rounded-xl border-2 px-3 py-2.5 text-left font-normal shadow-none',
              active
                ? 'border-primary-500 bg-primary-50 hover:bg-primary-50'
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
          </Button>
        );
      })}
    </div>
  );
}

function MakeBrowseContent({
  query,
  makeId,
  popular,
  other,
  results,
  loading,
  showAllOther,
  onShowAllOther,
  onSelect,
}: {
  query: string;
  makeId: string;
  popular: VehicleMake[];
  other: VehicleMake[];
  results: VehicleMake[];
  loading: boolean;
  showAllOther: boolean;
  onShowAllOther: () => void;
  onSelect: (make: VehicleMake) => void;
}) {
  const { t } = useI18n();
  const isSearching = Boolean(query.trim());

  if (loading && isSearching && results.length === 0) {
    return <ChipGridSkeleton count={12} />;
  }
  if (isSearching && results.length === 0) {
    return <p className="py-6 text-center text-sm text-gray-400">{t('common.noResults')}</p>;
  }
  if (isSearching) {
    return <MakeGrid makes={results} makeId={makeId} onSelect={onSelect} />;
  }
  if (popular.length === 0 && other.length === 0) {
    return <ChipGridSkeleton count={18} />;
  }

  return (
    <div className="space-y-4">
      {popular.length > 0 && (
        <section>
          <p className="mb-2 text-xs font-medium uppercase tracking-wide text-gray-400">
            {t('listing.filters.popularMakes')}
          </p>
          <MakeGrid makes={popular} makeId={makeId} onSelect={onSelect} />
        </section>
      )}
      {other.length > 0 && (
        <section className="space-y-2">
          {showAllOther ? (
            <>
              <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
                {t('listing.filters.allMakes')}
              </p>
              <MakeGrid makes={other} makeId={makeId} onSelect={onSelect} />
            </>
          ) : (
            <div className="flex justify-end">
              <Button
                type="button"
                variant="link"
                size="sm"
                onClick={onShowAllOther}
                className="h-auto px-0"
              >
                {t('listing.filters.allMakes')}
              </Button>
            </div>
          )}
        </section>
      )}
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
  const [showAllOther, setShowAllOther] = useState(false);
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
    if (!query.trim()) {
      setShowAllOther(false);
      return;
    }
    const timer = setTimeout(() => void loadMakes(query), 200);
    return () => clearTimeout(timer);
  }, [query, loadMakes]);

  useEffect(() => {
    if (!open || embedded) return;
    const onClick = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, [open, embedded]);

  const searchInput = (
    <input
      type="text"
      value={query}
      onChange={(e) => {
        setQuery(e.target.value);
        if (!embedded) setOpen(true);
      }}
      onFocus={() => {
        if (!embedded) {
          setOpen(true);
          if (query.trim()) void loadMakes(query);
        }
      }}
      placeholder={t('listing.make.search')}
      className={cn(
        'h-11 w-full rounded-xl border bg-white px-4 text-sm text-gray-900 placeholder:text-gray-400',
        'focus:border-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-600/20',
        error ? 'border-red-400' : 'border-gray-200',
      )}
    />
  );

  const browse = (
    <MakeBrowseContent
      query={query}
      makeId={makeId}
      popular={popular}
      other={other}
      results={results}
      loading={loading}
      showAllOther={showAllOther}
      onShowAllOther={() => setShowAllOther(true)}
      onSelect={onSelect}
    />
  );

  if (embedded) {
    return (
      <div className="flex w-full flex-col gap-3">
        {searchInput}
        {error && <p className="text-xs text-red-600">{error}</p>}
        <div className="max-h-[min(560px,65vh)] w-full overflow-y-auto pr-1">{browse}</div>
      </div>
    );
  }

  return (
    <div ref={rootRef} className="relative flex flex-col gap-1.5">
      <label className="text-sm font-medium text-gray-700">
        {t('car.make')} <span className="text-red-500">*</span>
      </label>

      <div className="relative">
        {searchInput}
        {makeId && value && (
          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-green-600">
            ✓
          </span>
        )}
      </div>

      {error && <p className="text-xs text-red-600">{error}</p>}

      {open && (
        <div className="absolute left-0 right-0 top-full z-40 mt-2 max-h-96 overflow-y-auto rounded-xl border border-gray-200 bg-white p-3 shadow-xl">
          {browse}
        </div>
      )}
    </div>
  );
}
