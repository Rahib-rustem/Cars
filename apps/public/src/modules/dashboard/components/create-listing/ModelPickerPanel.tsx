'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import type { VehicleModel, VehiclePickerModel } from '@cars/types';
import { Button, cn, ChipGridSkeleton } from '@/design-system';
import { useI18n } from '@/shared/contexts/I18nContext';
import { vehicleCatalogApi } from '../../services/vehicleCatalogApi';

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
  const { t } = useI18n();
  const [query, setQuery] = useState('');
  const [models, setModels] = useState<VehiclePickerModel[]>([]);
  const [loading, setLoading] = useState(false);
  const [showAll, setShowAll] = useState(false);

  const loadModels = useCallback(async (q: string) => {
    if (!makeId) return;
    setLoading(true);
    try {
      const res = await vehicleCatalogApi.pickerModelsForMake(makeId, q);
      setModels(res.data);
    } catch {
      setModels([]);
    } finally {
      setLoading(false);
    }
  }, [makeId]);

  useEffect(() => {
    setQuery('');
    setShowAll(false);
    void loadModels('');
  }, [makeId, loadModels]);

  useEffect(() => {
    const timer = setTimeout(() => void loadModels(query), 200);
    return () => clearTimeout(timer);
  }, [query, loadModels]);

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
      <div className={cn('mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between')}>
        {!embedded && (
          <div>
            <h3 className="text-sm font-semibold text-gray-900">{t('listing.model.pick')}</h3>
            <p className="text-xs text-gray-500">{makeName}</p>
          </div>
        )}
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t('listing.model.search')}
          className="h-11 w-full rounded-xl border border-gray-200 bg-white px-4 text-sm"
        />
      </div>

      {error && <p className="mb-2 text-xs text-red-600">{error}</p>}

      {loading && visibleModels.length === 0 ? (
        <ChipGridSkeleton count={12} className="grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5" />
      ) : visibleModels.length === 0 ? (
        <p className="py-8 text-center text-sm text-gray-400">{t('common.noResults')}</p>
      ) : (
        <div className="max-h-[min(560px,65vh)] w-full space-y-3 overflow-y-auto pr-1">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {visibleModels.map((model) => {
              const active = model.id === modelId || model.name === value;
              return (
                <motion.button
                  key={model.id}
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  onClick={() => onSelect(model)}
                  className={cn(
                    'rounded-xl border-2 px-3 py-3 text-left text-sm font-semibold transition-all',
                    active
                      ? 'border-primary-500 bg-primary-50 text-primary-800'
                      : 'border-gray-100 bg-white text-gray-800 hover:border-primary-200 hover:bg-primary-50/40',
                  )}
                >
                  {model.name}
                </motion.button>
              );
            })}
          </div>

          {hasMoreModels && !showAll && (
            <div className="flex justify-end pt-1">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setShowAll(true)}
                className="h-auto px-2 py-1 text-sm font-medium text-primary-600 shadow-none hover:bg-transparent hover:text-primary-700"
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
