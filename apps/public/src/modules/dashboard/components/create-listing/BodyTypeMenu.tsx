'use client';

import { useCallback, useEffect, useState } from 'react';
import type { VehicleOption } from '@cars/types';
import { cn, ChipGridSkeleton } from '@/design-system';
import { CarIcon, CheckIcon } from '@cars/ui/icons';
import { useI18n } from '@/shared/contexts/I18nContext';
import { vehicleCatalogApi } from '../../services/vehicleCatalogApi';
import { bodyCategoryIconUrl } from './bodyCategoryIcons';

interface Props {
  makeId: string;
  modelId: string;
  modelName: string;
  value: string;
  /** Category id — preferred for selected state matching. */
  valueId?: string;
  categories?: VehicleOption[];
  onChange: (bodyType: string, categoryId?: string) => void;
  error?: string;
  /** @deprecated Grid is always shown inline (marketplace style). */
  autoOpen?: boolean;
  /** @deprecated Grid is always shown inline (marketplace style). */
  embedded?: boolean;
}

export function BodyTypeMenu({
  makeId,
  modelId,
  modelName,
  value,
  valueId,
  categories,
  onChange,
  error,
}: Props) {
  const { t } = useI18n();
  const [options, setOptions] = useState<VehicleOption[]>([]);
  const [loading, setLoading] = useState(false);

  const disabled = !makeId || !modelId;

  const loadCategories = useCallback(async () => {
    if (categories && categories.length > 0) {
      setOptions(categories);
      return;
    }
    if (!makeId || !modelId) return;
    setLoading(true);
    try {
      const res = await vehicleCatalogApi.categoriesForModel(makeId, modelId, modelName);
      setOptions(res.data);
    } catch {
      setOptions([]);
    } finally {
      setLoading(false);
    }
  }, [categories, makeId, modelId, modelName]);

  useEffect(() => {
    if (!disabled) void loadCategories();
  }, [disabled, loadCategories]);

  if (disabled) {
    return <p className="text-sm text-gray-400">{t('listing.body.selectModelFirst')}</p>;
  }

  if (loading) {
    return <ChipGridSkeleton count={6} className="grid-cols-2 sm:grid-cols-3" />;
  }

  if (options.length === 0) {
    return <p className="py-6 text-center text-sm text-gray-400">{t('common.noResults')}</p>;
  }

  return (
    <div className="flex flex-col gap-1.5">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {options.map((opt) => {
          const selected = Boolean(valueId && valueId === opt.id) || value === opt.name;
          const icon = bodyCategoryIconUrl(opt.id, opt.iconUrl);
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => onChange(opt.name, opt.id)}
              className={cn(
                'group flex flex-col items-center gap-2 rounded-2xl border bg-white px-3 py-4 text-center transition-all duration-300 ease-out',
                selected
                  ? 'border-primary-500 bg-primary-50/60 ring-2 ring-primary-200'
                  : 'border-gray-200 hover:border-primary-300 hover:bg-gray-50',
              )}
            >
              <span
                className={cn(
                  'flex h-14 w-full items-center justify-center',
                  selected ? 'opacity-100' : 'opacity-80 group-hover:opacity-100',
                )}
              >
                {icon ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={icon} alt="" className="h-10 w-auto max-w-full object-contain" />
                ) : (
                  <CarIcon size={32} className={selected ? 'text-primary-600' : 'text-gray-400'} />
                )}
              </span>
              <span className="flex items-center gap-1.5">
                {selected && (
                  <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-primary-500 text-white">
                    <CheckIcon className="h-2.5 w-2.5" />
                  </span>
                )}
                <span className={cn('text-sm font-medium leading-tight', selected ? 'text-primary-800' : 'text-gray-800')}>
                  {opt.name}
                </span>
              </span>
            </button>
          );
        })}
      </div>
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}
