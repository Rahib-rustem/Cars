'use client';

import { useCallback, useEffect, useState } from 'react';
import type { VehicleOption } from '@cars/types';
import { Button, cn, ChipGridSkeleton } from '@cars/ui';
import { CarIcon, CheckIcon } from '@cars/ui/icons';
import { useListingFormI18n } from '../env/ListingFormEnv';
import { useCatalogApi } from './listingFormApis';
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
  const { t } = useListingFormI18n();
  const vehicleCatalogApi = useCatalogApi();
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
  }, [vehicleCatalogApi, categories, makeId, modelId, modelName]);

  useEffect(() => {
    if (!disabled) void loadCategories();
  }, [disabled, loadCategories]);

  if (disabled) {
    return <p className="text-sm text-gray-400">{t('listing.body.selectModelFirst')}</p>;
  }

  if (loading) {
    return <ChipGridSkeleton count={6} className="grid-cols-4 sm:grid-cols-4" />;
  }

  if (options.length === 0) {
    return <p className="py-6 text-center text-sm text-gray-400">{t('common.noResults')}</p>;
  }

  return (
    <div className="flex flex-col gap-1.5">
      <div className="grid grid-cols-4 gap-2 sm:grid-cols-4 md:grid-cols-5">
        {options.map((opt) => {
          const selected = Boolean(valueId && valueId === opt.id) || value === opt.name;
          const icon = bodyCategoryIconUrl(opt.id, opt.iconUrl);
          return (
            <Button
              key={opt.id}
              type="button"
              variant="ghost"
              size="auto"
              aria-pressed={selected}
              onClick={() => onChange(opt.name, opt.id)}
              className={cn(
                'group flex-col items-center gap-1.5 overflow-hidden rounded-xl border-2 bg-white px-2 py-2.5 text-center font-normal shadow-none',
                selected
                  ? 'border-primary-500 bg-primary-50 hover:bg-primary-50'
                  : 'border-gray-100 hover:border-primary-200 hover:bg-primary-50/40',
              )}
            >
              <span
                className={cn(
                  'flex h-9 w-full items-center justify-center',
                  selected ? 'opacity-100' : 'opacity-80 group-hover:opacity-100',
                )}
              >
                {icon ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={icon} alt="" className="h-7 w-auto max-w-full object-contain" />
                ) : (
                  <CarIcon size={22} className={selected ? 'text-primary-600' : 'text-gray-400'} />
                )}
              </span>
              <span className="flex items-center justify-center gap-1">
                {selected && (
                  <span className="flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full bg-primary-500 text-white">
                    <CheckIcon className="h-2 w-2" />
                  </span>
                )}
                <span
                  className={cn(
                    'text-xs font-medium leading-tight',
                    selected ? 'text-primary-800' : 'text-gray-800',
                  )}
                >
                  {opt.name}
                </span>
              </span>
            </Button>
          );
        })}
      </div>
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}
