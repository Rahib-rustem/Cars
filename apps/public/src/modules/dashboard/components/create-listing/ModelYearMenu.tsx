'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { cn } from '@/design-system';
import { CalendarIcon, ChevronDownIcon, CheckIcon } from '@cars/ui/icons';
import { useI18n } from '@/shared/contexts/I18nContext';
import { vehicleCatalogApi } from '../../services/vehicleCatalogApi';
import { deriveConditionFromYear } from './listingFormSchema';
import type { CarCondition } from '@cars/types';

interface Props {
  makeId: string;
  modelId: string;
  modelName: string;
  value: string;
  condition: CarCondition | '';
  fallbackYears: number[];
  onChange: (patch: { year: string; condition?: CarCondition | '' }) => void;
  error?: string;
  autoOpen?: boolean;
  embedded?: boolean;
}

export function ModelYearMenu({
  makeId,
  modelId,
  modelName,
  value,
  condition,
  fallbackYears,
  onChange,
  error,
  autoOpen = false,
  embedded = false,
}: Props) {
  const { t } = useI18n();
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [years, setYears] = useState<number[]>([]);
  const [loading, setLoading] = useState(false);

  const disabled = !makeId || !modelId;

  const loadYears = useCallback(async () => {
    if (!makeId || !modelId) {
      setYears([]);
      return;
    }
    setLoading(true);
    try {
      const res = await vehicleCatalogApi.modelProfile(makeId, modelId, { modelName });
      const modelYears = res.data.years?.length ? res.data.years : fallbackYears;
      setYears([...modelYears].sort((a, b) => b - a));
    } catch {
      setYears([...fallbackYears].sort((a, b) => b - a));
    } finally {
      setLoading(false);
    }
  }, [makeId, modelId, modelName, fallbackYears]);

  useEffect(() => {
    void loadYears();
  }, [loadYears]);

  useEffect(() => {
    if (autoOpen && !disabled) setOpen(true);
  }, [autoOpen, disabled]);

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
        <label className="text-sm font-medium text-gray-700">
          {t('car.year')} <span className="text-red-500">*</span>
        </label>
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
          {value || (disabled ? t('listing.spec.selectModelFirst') : t('listing.year.select'))}
        </span>
        <ChevronDownIcon size={16} className={cn('shrink-0 text-gray-400', open && 'rotate-180')} />
      </button>

      {error && <p className="text-xs text-red-600">{error}</p>}

      {open && !disabled && (
        <div
          className={cn(
            'max-h-56 overflow-y-auto rounded-xl border border-gray-200 bg-white p-2 shadow-xl',
            embedded ? 'relative mt-2' : 'absolute left-0 right-0 top-full z-40 mt-2',
          )}
        >
          {loading ? (
            <p className="py-6 text-center text-sm text-gray-400">{t('common.loading')}</p>
          ) : years.length === 0 ? (
            <p className="py-6 text-center text-sm text-gray-400">{t('common.noResults')}</p>
          ) : (
            years.map((y) => {
              const key = String(y);
              const active = value === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    onChange({
                      year: key,
                      condition: deriveConditionFromYear(key, condition),
                    });
                    setOpen(false);
                  }}
                  className={cn(
                    'flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm transition-colors',
                    active ? 'bg-primary-50 text-primary-800' : 'hover:bg-gray-50',
                  )}
                >
                  <CalendarIcon size={16} className={active ? 'text-primary-600' : 'text-gray-400'} />
                  <span className="flex-1">{y}</span>
                  {active && <CheckIcon size={14} className="text-primary-600" />}
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
