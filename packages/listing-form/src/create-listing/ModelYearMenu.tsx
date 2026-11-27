'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Button, cn, ChipGridSkeleton } from '@cars/ui';
import { CalendarIcon, ChevronDownIcon, CheckIcon } from '@cars/ui/icons';
import { useDismissOnOutside } from '@cars/ui/hooks/useDismissOnOutside';
import { useListingFormI18n } from '../env/ListingFormEnv';

interface Props {
  makeId: string;
  modelId: string;
  value: string;
  fallbackYears: number[];
  /** True while the parent's own model-profile fetch (which `fallbackYears` is derived
   * from) is still in flight — drives the skeleton here instead of this component doing
   * its own redundant fetch of the same data. */
  loading?: boolean;
  onChange: (patch: { year: string }) => void;
  error?: string;
  autoOpen?: boolean;
  embedded?: boolean;
}

export function ModelYearMenu({
  makeId,
  modelId,
  value,
  fallbackYears,
  loading = false,
  onChange,
  error,
  autoOpen = false,
  embedded = false,
}: Props) {
  const { t } = useListingFormI18n();
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const years = useMemo(() => [...fallbackYears].sort((a, b) => b - a), [fallbackYears]);

  const disabled = !makeId || !modelId;

  useEffect(() => {
    if (autoOpen && !disabled) setOpen(true);
  }, [autoOpen, disabled]);

  useDismissOnOutside(open, rootRef, () => setOpen(false));

  const yearButton = (y: number) => {
    const key = String(y);
    const active = value === key;
    if (embedded) {
      // A year is one line of text; keep its card compact.
      return (
        <Button
          key={key}
          type="button"
          variant="ghost"
          aria-pressed={active}
          onClick={() => onChange({ year: key })}
          className={cn(
            'h-10 min-h-10 items-center justify-center rounded-xl border-2 px-2 py-1.5 text-center font-normal shadow-none',
            active
              ? 'border-primary-500 bg-primary-50 hover:bg-primary-50'
              : 'border-gray-100 hover:border-primary-200 hover:bg-primary-50/40',
          )}
        >
          <span className="text-sm font-medium text-gray-900">{y}</span>
        </Button>
      );
    }
    return (
      <Button
        key={key}
        type="button"
        variant="ghost"
        aria-pressed={active}
        onClick={() => {
          onChange({ year: key });
          setOpen(false);
        }}
        className={cn(
          'flex h-auto w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm font-normal shadow-none',
          active ? 'bg-primary-50 text-primary-800 hover:bg-primary-50' : 'hover:bg-gray-50',
        )}
      >
        <CalendarIcon size={16} className={active ? 'text-primary-600' : 'text-gray-400'} />
        <span className="flex-1">{y}</span>
        {active && <CheckIcon size={14} className="text-primary-600" />}
      </Button>
    );
  };

  const yearList = loading ? (
    <ChipGridSkeleton count={12} className="grid-cols-4 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6" />
  ) : years.length === 0 ? (
    <p className="py-6 text-center text-sm text-gray-400">{t('common.noResults')}</p>
  ) : embedded ? (
    <div className="grid grid-cols-4 gap-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6">
      {years.map(yearButton)}
    </div>
  ) : (
    years.map(yearButton)
  );

  if (embedded) {
    return (
      <div className="flex flex-col gap-1.5">
        {error && <p className="text-xs text-red-600">{error}</p>}
        {disabled ? (
          <p className="text-sm text-gray-400">{t('listing.spec.selectModelFirst')}</p>
        ) : (
          yearList
        )}
      </div>
    );
  }

  return (
    <div ref={rootRef} className="relative flex flex-col gap-1.5">
      <label className="text-sm font-medium text-gray-700">
        {t('car.year')} <span className="text-red-500">*</span>
      </label>

      <Button
        type="button"
        variant="ghost"
        disabled={disabled}
        onClick={() => !disabled && setOpen((v) => !v)}
        className={cn(
          'flex h-11 w-full items-center justify-between gap-2 rounded-xl border bg-white px-4 text-left text-sm font-normal shadow-none',
          disabled && 'cursor-not-allowed bg-gray-50 text-gray-400',
          'border-gray-200',
        )}
      >
        <span className={cn('truncate', value ? 'text-gray-900' : 'text-gray-400')}>
          {value || (disabled ? t('listing.spec.selectModelFirst') : t('listing.year.select'))}
        </span>
        <ChevronDownIcon size={16} className={cn('shrink-0 text-gray-400', open && 'rotate-180')} />
      </Button>

      {error && <p className="text-xs text-red-600">{error}</p>}

      {open && !disabled && (
        <div className="absolute left-0 right-0 top-full z-40 mt-2 max-h-56 overflow-y-auto rounded-xl border border-gray-200 bg-white p-2 shadow-xl">
          {yearList}
        </div>
      )}
    </div>
  );
}

