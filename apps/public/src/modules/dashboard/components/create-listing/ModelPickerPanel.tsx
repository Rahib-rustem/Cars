'use client';

import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import type { VehicleModel } from '@cars/types';
import { cn } from '@/design-system';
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
  const [models, setModels] = useState<VehicleModel[]>([]);
  const [loading, setLoading] = useState(false);

  const loadModels = useCallback(async (q: string) => {
    if (!makeId) return;
    setLoading(true);
    try {
      const res = await vehicleCatalogApi.modelsForMake(makeId, q, 80);
      setModels(res.data);
    } catch {
      setModels([]);
    } finally {
      setLoading(false);
    }
  }, [makeId]);

  useEffect(() => {
    setQuery('');
    void loadModels('');
  }, [makeId, loadModels]);

  useEffect(() => {
    const timer = setTimeout(() => void loadModels(query), 200);
    return () => clearTimeout(timer);
  }, [query, loadModels]);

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

      {loading && models.length === 0 ? (
        <p className="py-8 text-center text-sm text-gray-400">{t('common.loading')}</p>
      ) : models.length === 0 ? (
        <p className="py-8 text-center text-sm text-gray-400">{t('common.noResults')}</p>
      ) : (
        <div className="grid max-h-64 grid-cols-2 gap-2 overflow-y-auto sm:grid-cols-3 md:grid-cols-4">
          {models.map((model) => {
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
      )}
    </div>
  );
}
