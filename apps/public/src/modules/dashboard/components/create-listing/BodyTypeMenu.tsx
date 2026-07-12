'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { VehicleOption } from '@cars/types';
import { cn } from '@/design-system';
import { CarIcon, ChevronDownIcon, CheckIcon } from '@cars/ui/icons';
import { useI18n } from '@/shared/contexts/I18nContext';
import { vehicleCatalogApi } from '../../services/vehicleCatalogApi';

interface Props {
  makeId: string;
  modelId: string;
  modelName: string;
  value: string;
  categories?: VehicleOption[];
  onChange: (bodyType: string, categoryId?: string) => void;
  error?: string;
  autoOpen?: boolean;
  embedded?: boolean;
}

export function BodyTypeMenu({ makeId, modelId, modelName, value, categories, onChange, error, autoOpen = false, embedded = false }: Props) {
  const { t } = useI18n();
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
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
    if (autoOpen && !disabled) {
      setOpen(true);
      void loadCategories();
    }
  }, [autoOpen, disabled, loadCategories]);

  useEffect(() => {
    if (open) void loadCategories();
  }, [open, loadCategories]);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, [open]);

  return (
    <div ref={rootRef} className="relative flex flex-col gap-1.5">
      {!embedded && (
        <label className="text-sm font-medium text-gray-700">{t('car.body')}</label>
      )}

      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setOpen((v) => !v)}
        className={cn(
          'flex h-11 w-full items-center justify-between gap-2 rounded-xl border bg-white px-4 text-left text-sm',
          disabled && 'cursor-not-allowed bg-gray-50 text-gray-400',
          error ? 'border-red-400' : 'border-gray-200',
        )}
      >
        <span className={cn('truncate', value ? 'text-gray-900' : 'text-gray-400')}>
          {value || (disabled ? t('listing.body.selectModelFirst') : t('listing.body.select'))}
        </span>
        <ChevronDownIcon size={16} className={cn('shrink-0 text-gray-400', open && 'rotate-180')} />
      </button>

      {error && <p className="text-xs text-red-600">{error}</p>}

      {open && !disabled && (
        <div
          className={cn(
            'rounded-xl border border-gray-200 bg-white p-3 shadow-xl',
            embedded ? 'relative mt-2' : 'absolute left-0 right-0 top-full z-40 mt-2',
          )}
        >
          {loading ? (
            <p className="py-6 text-center text-sm text-gray-400">{t('common.loading')}</p>
          ) : options.length === 0 ? (
            <p className="py-6 text-center text-sm text-gray-400">{t('common.noResults')}</p>
          ) : (
            <div className="grid max-h-56 grid-cols-1 gap-1 overflow-y-auto sm:grid-cols-2">
              {options.map((opt) => {
                const active = value === opt.name;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      onChange(opt.name, opt.id);
                      setOpen(false);
                    }}
                    className={cn(
                      'flex items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm transition-colors',
                      active ? 'bg-primary-50 text-primary-800' : 'hover:bg-gray-50',
                    )}
                  >
                    <CarIcon size={16} className={active ? 'text-primary-600' : 'text-gray-400'} />
                    <span className="flex-1">{opt.name}</span>
                    {active && <CheckIcon size={14} className="text-primary-600" />}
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
