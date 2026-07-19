'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import type { VehicleModel, VehiclePickerModel } from '@cars/types';
import { cn, ChipGridSkeleton } from '@/design-system';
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
    <div className={cn('rounded-xl border border-gray-200 bg-gray-50/80 p-4', embedded && 'border-0 bg-transparent p-0')}>
      <div className={cn('mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between', embedded && 'mb-2')}>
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
          className="h-9 w-full rounded-lg border border-gray-200 bg-white px-3 text-sm sm:max-w-xs"
        />
      </div>

      {error && <p className="mb-2 text-xs text-red-600">{error}</p>}

      {loading && visibleModels.length === 0 ? (
        <ChipGridSkeleton count={9} className="grid-cols-2 sm:grid-cols-3" />
      ) : visibleModels.length === 0 ? (
        <p className="py-8 text-center text-sm text-gray-400">{t('common.noResults')}</p>
      ) : (
        <div className="max-h-[28rem] space-y-3 overflow-y-auto pr-1">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {visibleModels.map((model) => {
              const active = model.id === modelId || model.name === value;
              return (
                <motion.button
                  key={model.id}
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  onClick={() => onSelect(model)}
                  className={cn(
                    'rounded-lg border-2 px-3 py-2.5 text-left text-sm font-semibold transition-all',
                    active
                      ? 'border-primary-500 bg-primary-50 text-primary-800 shadow-glow'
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
              <button
                type="button"
                onClick={() => setShowAll(true)}
                className="text-sm font-medium text-primary-600 hover:text-primary-700"
              >
                {t('listing.model.allModels')}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
