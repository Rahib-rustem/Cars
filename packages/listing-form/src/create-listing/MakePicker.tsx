'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { VehicleMake } from '@cars/types';
import { Button, ChipGridSkeleton, Input, cn } from '@cars/ui';
import { CarIcon } from '@cars/ui/icons';
import { useDismissOnOutside } from '@cars/ui/hooks/useDismissOnOutside';
import { useListingFormI18n } from '../env/ListingFormEnv';
import { useCatalogApi } from './listingFormApis';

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
    <div className="grid grid-cols-4 gap-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6">
      {makes.map((make) => {
        const active = make.id === makeId;
        return (
          <Button
            key={make.id}
            type="button"
            variant="ghost"
            onClick={() => onSelect(make)}
            className={cn(
              // Icon above the name, both centered — matches the mobile
              // app's card exactly (logo/name side by side used to get cut
              // off once this grid went to 4 columns and each cell got
              // narrow).
              'h-auto min-h-[72px] flex-col items-center justify-center gap-1 rounded-xl border-2 px-2 py-2.5 text-center font-normal shadow-none',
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
            <span className="w-full min-w-0 truncate text-sm font-medium text-gray-900">{make.name}</span>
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
  loadFailed,
  onRetry,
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
  /** The list request itself failed — not the same as «nothing matches». */
  loadFailed: boolean;
  onRetry: () => void;
}) {
  const { t } = useListingFormI18n();
  const isSearching = Boolean(query.trim());

  // Before 2026-11-17 a failed request read «Nəticə tapılmadı» (search) or spun forever (the
  // grouped list): a dealer typing «Mitsubishi» was told the make does not exist.
  if (loadFailed && !(isSearching && results.length > 0)) {
    return (
      <div role="alert" className="flex flex-col items-center gap-3 py-6 text-center">
        <p className="text-sm text-gray-600">{t('listing.picker.loadFailed')}</p>
        <Button type="button" variant="secondary" size="sm" onClick={onRetry}>
          {t('action.retry')}
        </Button>
      </div>
    );
  }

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
  const { t } = useListingFormI18n();
  const vehicleCatalogApi = useCatalogApi();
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

  const [groupedFailed, setGroupedFailed] = useState(false);
  const [searchFailed, setSearchFailed] = useState(false);

  const loadGrouped = useCallback(() => {
    setGroupedFailed(false);
    vehicleCatalogApi.groupedMakes()
      .then((res) => {
        setPopular(res.data.popular);
        setOther(res.data.other);
      })
      .catch((err) => {
        console.error('[make-picker] loading the make list failed', err);
        setGroupedFailed(true);
      });
  }, [vehicleCatalogApi]);

  useEffect(() => {
    loadGrouped();
  }, [loadGrouped]);

  const loadMakes = useCallback(async (q: string) => {
    setLoading(true);
    setSearchFailed(false);
    try {
      const res = await vehicleCatalogApi.searchMakes(q, 100);
      setResults(res.data);
    } catch (err) {
      console.error('[make-picker] searching makes failed', err);
      setResults([]);
      setSearchFailed(true);
    } finally {
      setLoading(false);
    }
  }, [vehicleCatalogApi]);

  useEffect(() => {
    if (!query.trim()) {
      setShowAllOther(false);
      return;
    }
    const timer = setTimeout(() => void loadMakes(query), 200);
    return () => clearTimeout(timer);
  }, [query, loadMakes]);

  useDismissOnOutside(Boolean(open && !embedded), rootRef, () => setOpen(false));

  const searchInput = (
    <Input
      type="search"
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
      error={embedded ? error : undefined}
      className="h-11 rounded-xl px-4"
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
      loadFailed={query.trim() ? searchFailed : groupedFailed}
      onRetry={() => (query.trim() ? void loadMakes(query) : loadGrouped())}
    />
  );

  if (embedded) {
    return (
      <div className="flex w-full flex-col gap-3">
        {searchInput}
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
