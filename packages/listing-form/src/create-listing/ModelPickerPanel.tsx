'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { VehicleModel, VehiclePickerModel } from '@cars/types';
import { Button, ChipGridSkeleton, Input, cn } from '@cars/ui';
import { useListingFormI18n } from '../env/ListingFormEnv';
import { useCatalogApi } from './listingFormApis';

// Matches useAutoSelectSingleOption's pace — a beat so the user sees the model
// list appear before it self-selects, rather than it looking like nothing happened.
const AUTO_SELECT_DELAY_MS = 480;

interface Props {
  makeId: string;
  makeName: string;
  value: string;
  modelId: string;
  onSelect: (model: VehicleModel) => void;
  error?: string;
  embedded?: boolean;
}

export function ModelPickerPanel({ makeId, makeName, value, modelId, onSelect, error, embedded = false }: Props) {
  const { t } = useListingFormI18n();
  const vehicleCatalogApi = useCatalogApi();
  const [query, setQuery] = useState('');
  const [models, setModels] = useState<VehiclePickerModel[]>([]);
  const [loading, setLoading] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);

  // Only the latest request may fill the list. Before 2026-11-16 the make's full list (asked for
  // on make change) could answer after a search typed right away and overwrite it — «Cayenne GTS
  // Coupe» typed, the whole Porsche list shown.
  const latestRequest = useRef(0);
  const loadModels = useCallback(async (q: string) => {
    if (!makeId) return;
    const request = ++latestRequest.current;
    setLoading(true);
    setLoadFailed(false);
    try {
      const res = await vehicleCatalogApi.pickerModelsForMake(makeId, q);
      if (request === latestRequest.current) setModels(res.data);
    } catch (err) {
      console.error('[model-picker] loading models failed', err);
      if (request === latestRequest.current) {
        setModels([]);
        setLoadFailed(true);
      }
    } finally {
      if (request === latestRequest.current) setLoading(false);
    }
  }, [vehicleCatalogApi, makeId]);
  const loadModelsRef = useRef(loadModels);
  loadModelsRef.current = loadModels;

  useEffect(() => {
    setQuery('');
    setShowAll(false);
    void loadModels('');
  }, [makeId, loadModels]);

  // Deliberately NOT depending on `loadModels` here — it's recreated whenever `makeId`
  // changes, which would re-fire this debounce for the *same* (still-empty) query and
  // duplicate the fetch the effect above already made, flashing the loading skeleton
  // twice for one make selection. This should react only to the user actually typing.
  useEffect(() => {
    const timer = setTimeout(() => void loadModelsRef.current(query), 200);
    return () => clearTimeout(timer);
  }, [query]);

  // If this make only has one model at all (unfiltered — `!query`), pick it automatically
  // instead of making the user click the single chip. Matches useAutoSelectSingleOption's
  // behavior for year/body/generation/etc. one step earlier in the same cascade.
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  useEffect(() => {
    if (modelId || loading || query.trim() || models.length !== 1) return;
    const only = models[0];
    const timer = window.setTimeout(() => onSelectRef.current(only), AUTO_SELECT_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [modelId, loading, query, models]);

  const visibleModels = useMemo(() => {
    if (query.trim() || showAll) {
      return models;
    }
    const suggested = models.filter((model) => model.suggested);
    return suggested.length > 0 ? suggested : models.slice(0, 20);
  }, [models, query, showAll]);

  const hasMoreModels = !query.trim() && models.length > visibleModels.length;

  if (!makeId) return null;

  return (
    <div
      className={cn(
        'w-full',
        !embedded && 'rounded-xl border border-gray-200 bg-gray-50/80 p-4',
      )}
    >
      <div className="mb-3 flex flex-col gap-2">
        {!embedded && (
          <div>
            <h3 className="text-sm font-semibold text-gray-900">{t('listing.model.pick')}</h3>
            <p className="text-xs text-gray-500">{makeName}</p>
          </div>
        )}
        <Input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t('listing.model.search')}
          className="h-11 w-full rounded-xl"
        />
      </div>

      {error && <p className="mb-2 text-xs text-red-600">{error}</p>}

      {/* a failed request is not «no models» (before 2026-11-17 it read «Nəticə tapılmadı») */}
      {loadFailed && !loading ? (
        <div role="alert" className="flex flex-col items-center gap-3 py-8 text-center">
          <p className="text-sm text-gray-600">{t('listing.picker.loadFailed')}</p>
          <Button type="button" variant="secondary" size="sm" onClick={() => void loadModels(query)}>
            {t('action.retry')}
          </Button>
        </div>
      ) : loading && visibleModels.length === 0 ? (
        <ChipGridSkeleton count={12} className="grid-cols-4 sm:grid-cols-4 md:grid-cols-5" />
      ) : visibleModels.length === 0 ? (
        <p className="py-8 text-center text-sm text-gray-400">{t('common.noResults')}</p>
      ) : (
        <div className="max-h-[min(560px,65vh)] w-full space-y-3 overflow-y-auto pr-1">
          {/* Same standard grid and card shape as the make picker — a
              centered name, no icon slot (models have no logo of their
              own, and repeating a generic glyph on every cell read as
              noise) — instead of the left-aligned text row this used to
              be, which read as an ad-hoc, differently-shaped grid next to
              markalar. Long names wrap to a second line rather than
              truncating — every model's full name must stay readable. */}
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6">
            {visibleModels.map((model) => {
              const active = model.id === modelId || model.name === value;
              return (
                <Button
                  key={model.id}
                  type="button"
                  variant="ghost"
                  onClick={() => onSelect(model)}
                  className={cn(
                    'h-auto min-h-[72px] items-center justify-center rounded-xl border-2 px-2 py-2.5 text-center font-normal shadow-none',
                    active
                      ? 'border-primary-500 bg-primary-50 hover:bg-primary-50'
                      : 'border-gray-100 hover:border-primary-200 hover:bg-primary-50/40',
                  )}
                >
                  <span className="flex w-full min-w-0 flex-col gap-0.5">
                    <span className="break-words text-sm font-medium text-gray-900">{model.name}</span>
                    {/* found through a model inside the group («C 300» → C-Class): say which one */}
                    {query.trim() && model.matchedModel && (
                      <span className="break-words text-xs font-normal text-gray-500">
                        {t('listing.model.matched', { model: model.matchedModel })}
                      </span>
                    )}
                  </span>
                </Button>
              );
            })}
          </div>

          {hasMoreModels && !showAll && (
            <div className="flex justify-end pt-1">
              <Button
                type="button"
                variant="ghost"
                size="auto"
                onClick={() => setShowAll(true)}
                className="px-2 py-1 text-sm font-medium text-primary-600 shadow-none hover:bg-transparent hover:text-primary-700"
              >
                {t('listing.model.allModels')}
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
