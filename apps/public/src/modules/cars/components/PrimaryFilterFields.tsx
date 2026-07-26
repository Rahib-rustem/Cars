'use client';

import { Button, CitySelect, Input, Select, cn } from '@/design-system';
import { FUEL_TYPE_LABELS, fuelTypeKey } from '@cars/shared';
import type { FuelType } from '@cars/types';
import { useI18n } from '@/shared/contexts/I18nContext';
import { useLoadCities } from '@/shared/hooks/useLoadCities';
import { FilterSuggestInput } from './FilterSuggestInput';
import {
  BODY_TYPE_OPTIONS,
  type CarFilterValues,
} from './carFilterUtils';

/** Min/max pair — joined dual field for related ranges. */
export function ConnectedRange({
  groupLabel,
  fromPlaceholder,
  toPlaceholder,
  fromValue,
  toValue,
  onFromChange,
  onToChange,
}: {
  groupLabel: string;
  fromPlaceholder: string;
  toPlaceholder: string;
  fromValue: string;
  toValue: string;
  onFromChange: (v: string) => void;
  onToChange: (v: string) => void;
}) {
  return (
    <div
      className="flex overflow-hidden rounded-lg border border-gray-200 bg-white focus-within:border-primary-600 focus-within:ring-2 focus-within:ring-primary-600"
      role="group"
      aria-label={groupLabel}
    >
      <Input
        type="number"
        placeholder={fromPlaceholder}
        value={fromValue}
        onChange={(e) => onFromChange(e.target.value)}
        aria-label={fromPlaceholder}
        className="h-10 rounded-none border-0 px-2.5 shadow-none focus:ring-0"
      />
      <span
        className="flex shrink-0 items-center border-x border-gray-100 bg-gray-50 px-1.5 text-xs text-gray-400"
        aria-hidden
      >
        –
      </span>
      <Input
        type="number"
        placeholder={toPlaceholder}
        value={toValue}
        onChange={(e) => onToChange(e.target.value)}
        aria-label={toPlaceholder}
        className="h-10 rounded-none border-0 px-2.5 shadow-none focus:ring-0"
      />
    </div>
  );
}

/** Condition / availability toggles — same radius as inputs (`rounded-lg`). */
export function FilterPillGroup({
  options,
  value,
  onChange,
  className,
  size = 'sm',
  spread = false,
}: {
  options: { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
  className?: string;
  size?: 'sm' | 'md';
  /** Grow buttons evenly across available row width */
  spread?: boolean;
}) {
  return (
    <div
      role="group"
      className={cn(spread ? 'flex min-w-0 flex-1 gap-1.5' : 'flex flex-wrap gap-1.5', className)}
    >
      {options.map((opt) => {
        const active = value === opt.value;
        return (
          <Button
            key={opt.value || 'all'}
            type="button"
            variant="secondary"
            onClick={() => onChange(opt.value)}
            className={cn(
              'rounded-lg font-semibold shadow-none',
              size === 'md' ? 'h-10 px-4 text-xs' : 'h-10 px-3.5 text-xs',
              spread ? 'min-w-0 flex-1 basis-0' : 'shrink-0',
              active
                ? 'border-primary-500 bg-primary-50 text-primary-800 hover:bg-primary-50'
                : 'border-gray-200 bg-white text-gray-700 hover:border-primary-200 hover:bg-primary-50/40',
            )}
          >
            {opt.label}
          </Button>
        );
      })}
    </div>
  );
}

/** Compact segmented control for advanced panels (seller type, etc.). */
export function SegmentedControl({
  options,
  value,
  onChange,
  className,
  size = 'md',
}: {
  options: { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
  className?: string;
  size?: 'md' | 'sm';
}) {
  return (
    <div
      role="group"
      className={cn(
        'inline-flex h-10 w-full overflow-hidden rounded-lg border border-gray-200 bg-white',
        className,
      )}
    >
      {options.map((opt, i) => {
        const active = value === opt.value;
        return (
          <Button
            key={opt.value || 'all'}
            type="button"
            variant="ghost"
            onClick={() => onChange(opt.value)}
            className={cn(
              'relative h-full flex-1 rounded-none font-semibold shadow-none',
              size === 'md' ? 'px-2 text-xs' : 'px-1.5 text-[11px]',
              i > 0 && 'border-l border-gray-200',
              active
                ? 'bg-primary-50 text-primary-800 hover:bg-primary-50'
                : 'bg-white text-gray-700 hover:bg-primary-50/40',
            )}
          >
            {opt.label}
          </Button>
        );
      })}
    </div>
  );
}

export function FilterChipToggle({
  active,
  onClick,
  children,
  size = 'sm',
  spread = false,
  className,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
  size?: 'sm' | 'md';
  spread?: boolean;
  className?: string;
}) {
  return (
    <Button
      type="button"
      variant="secondary"
      onClick={onClick}
      className={cn(
        'rounded-lg font-semibold shadow-none',
        size === 'md' ? 'h-10 px-3 text-xs' : 'h-10 px-3.5 text-xs',
        spread ? 'min-w-0 flex-1' : 'shrink-0',
        active
          ? 'border-primary-500 bg-primary-50 text-primary-800 hover:bg-primary-50'
          : 'border-gray-200 bg-white text-gray-700 hover:border-primary-200 hover:bg-primary-50/40',
        className,
      )}
    >
      {children}
    </Button>
  );
}

function FieldCaption({ children }: { children: React.ReactNode }) {
  return <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-gray-500">{children}</p>;
}

interface PrimaryFilterFieldsProps {
  values: CarFilterValues;
  makeId: string;
  set: (key: string, val: string) => void;
  setValues: React.Dispatch<React.SetStateAction<CarFilterValues>>;
  conditionOptions: { value: string; label: string }[];
  onToggleCredit: () => void;
  onToggleBarter: () => void;
  /** Desktop search composition vs stacked mobile sheet */
  dense?: boolean;
  /** Search CTA — second row when panel is compact; omitted while advanced is open */
  trailing?: React.ReactNode;
}

/**
 * Primary filter fields — same capabilities as a marketplace filter,
 * composed as Avtoline search (intent → command bar → refine), not a dense form grid.
 */
export function PrimaryFilterFields({
  values,
  makeId,
  set,
  setValues,
  conditionOptions,
  onToggleCredit,
  onToggleBarter,
  dense = false,
  trailing,
}: PrimaryFilterFieldsProps) {
  const { t } = useI18n();
  const loadCities = useLoadCities();

  const bodyOptions = BODY_TYPE_OPTIONS.map((o) => ({
    value: o.value,
    label: t(o.labelKey as Parameters<typeof t>[0]),
  }));
  const fuelOptions = (Object.keys(FUEL_TYPE_LABELS) as FuelType[]).map((v) => ({
    value: v,
    label: t(fuelTypeKey(v)),
  }));

  if (dense) {
    return (
      <div className="space-y-4">
        {/* Row 1: make / model / city / condition / credit+barter */}
        <div className="grid grid-cols-5 items-center gap-1.5 rounded-2xl bg-white/90 p-2 shadow-sm ring-1 ring-black/[0.04]">
          <div className="min-w-0">
            <FilterSuggestInput
              mode="make"
              placeholder={t('car.make')}
              value={values.make ?? ''}
              onChange={(name) => {
                setValues((prev) => {
                  const next: CarFilterValues = { ...prev, make: name };
                  if (prev.make !== name) delete next.model;
                  return next;
                });
              }}
            />
          </div>
          <div className="min-w-0">
            <FilterSuggestInput
              mode="model"
              makeId={makeId}
              disabled={!values.make?.trim()}
              placeholder={t('car.model')}
              value={values.model ?? ''}
              onChange={(name) => set('model', name)}
            />
          </div>
          <div className="min-w-0">
            <CitySelect
              value={values.location ?? ''}
              onChange={(location) => set('location', location)}
              loadCities={loadCities}
              placeholder={t('listing.filters.anyCity')}
              searchPlaceholder={t('action.search')}
              emptyMessage={t('listing.filters.suggestEmpty')}
              loadFailedMessage={t('admin.cars.citiesLoadError')}
              clearable
            />
          </div>

          <div className="min-w-0">
            <FilterPillGroup
              spread
              size="md"
              value={values.condition ?? ''}
              onChange={(v) => set('condition', v)}
              options={conditionOptions}
            />
          </div>

          <div className="flex min-w-0 gap-1.5">
            <FilterChipToggle
              size="md"
              spread
              active={values.creditAvailable === 'true'}
              onClick={onToggleCredit}
            >
              {t('listing.filters.credit')}
            </FilterChipToggle>
            <FilterChipToggle
              size="md"
              spread
              active={values.barterPossible === 'true'}
              onClick={onToggleBarter}
            >
              {t('listing.filters.barter')}
            </FilterChipToggle>
          </div>
        </div>

        {/* Row 2: price / year / body / fuel / search */}
        <div
          className={cn(
            'grid items-end gap-2.5',
            trailing ? 'grid-cols-12' : 'grid-cols-10',
          )}
        >
          <div className="col-span-3">
            <FieldCaption>{t('car.price')}</FieldCaption>
            <ConnectedRange
              groupLabel={t('car.price')}
              fromPlaceholder={t('listing.filters.priceFrom')}
              toPlaceholder={t('listing.filters.priceTo')}
              fromValue={values.priceMin ?? ''}
              toValue={values.priceMax ?? ''}
              onFromChange={(v) => set('priceMin', v)}
              onToChange={(v) => set('priceMax', v)}
            />
          </div>
          <div className="col-span-3">
            <FieldCaption>{t('listing.filters.year')}</FieldCaption>
            <ConnectedRange
              groupLabel={t('listing.filters.year')}
              fromPlaceholder={t('listing.filters.yearFrom')}
              toPlaceholder={t('listing.filters.yearTo')}
              fromValue={values.yearMin ?? ''}
              toValue={values.yearMax ?? ''}
              onFromChange={(v) => set('yearMin', v)}
              onToChange={(v) => set('yearMax', v)}
            />
          </div>
          <div className="col-span-2">
            <FieldCaption>{t('car.body')}</FieldCaption>
            <Select
              aria-label={t('car.body')}
              options={bodyOptions}
              value={values.bodyType ?? ''}
              onChange={(e) => set('bodyType', e.target.value)}
              placeholder={t('car.body')}
            />
          </div>
          <div className="col-span-2">
            <FieldCaption>{t('car.fuel')}</FieldCaption>
            <Select
              aria-label={t('car.fuel')}
              options={fuelOptions}
              value={values.fuelType ?? ''}
              onChange={(e) => set('fuelType', e.target.value)}
              placeholder={t('car.fuel')}
            />
          </div>
          {trailing ? (
            <div className="col-span-2 flex items-end [&_button]:w-full">{trailing}</div>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <FilterSuggestInput
          mode="make"
          label={t('car.make')}
          placeholder={t('car.make')}
          value={values.make ?? ''}
          onChange={(name) => {
            setValues((prev) => {
              const next: CarFilterValues = { ...prev, make: name };
              if (prev.make !== name) delete next.model;
              return next;
            });
          }}
        />
        <FilterSuggestInput
          mode="model"
          makeId={makeId}
          disabled={!values.make?.trim()}
          label={t('car.model')}
          placeholder={
            values.make?.trim() ? t('car.model') : t('listing.filters.selectMakeFirst')
          }
          value={values.model ?? ''}
          onChange={(name) => set('model', name)}
        />
      </div>
      <div>
        <p className="mb-1.5 text-[13px] font-medium text-gray-700">{t('car.condition')}</p>
        <FilterPillGroup
          value={values.condition ?? ''}
          onChange={(v) => set('condition', v)}
          options={conditionOptions}
        />
      </div>
      <CitySelect
        label={t('car.location')}
        value={values.location ?? ''}
        onChange={(location) => set('location', location)}
        loadCities={loadCities}
        placeholder={t('listing.filters.anyCity')}
        searchPlaceholder={t('action.search')}
        emptyMessage={t('listing.filters.suggestEmpty')}
        loadFailedMessage={t('admin.cars.citiesLoadError')}
        clearable
      />
      <div>
        <p className="mb-1.5 text-[13px] font-medium text-gray-700">{t('car.price')}</p>
        <ConnectedRange
          groupLabel={t('car.price')}
          fromPlaceholder={t('listing.filters.priceFrom')}
          toPlaceholder={t('listing.filters.priceTo')}
          fromValue={values.priceMin ?? ''}
          toValue={values.priceMax ?? ''}
          onFromChange={(v) => set('priceMin', v)}
          onToChange={(v) => set('priceMax', v)}
        />
      </div>
      <div className="flex flex-wrap gap-1.5">
        <FilterChipToggle active={values.creditAvailable === 'true'} onClick={onToggleCredit}>
          {t('listing.filters.credit')}
        </FilterChipToggle>
        <FilterChipToggle active={values.barterPossible === 'true'} onClick={onToggleBarter}>
          {t('listing.filters.barter')}
        </FilterChipToggle>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Select
          label={t('car.body')}
          options={bodyOptions}
          value={values.bodyType ?? ''}
          onChange={(e) => set('bodyType', e.target.value)}
          placeholder={t('car.body')}
        />
        <Select
          label={t('car.fuel')}
          options={fuelOptions}
          value={values.fuelType ?? ''}
          onChange={(e) => set('fuelType', e.target.value)}
          placeholder={t('car.fuel')}
        />
      </div>
      <div>
        <p className="mb-1.5 text-[13px] font-medium text-gray-700">{t('listing.filters.year')}</p>
        <ConnectedRange
          groupLabel={t('listing.filters.year')}
          fromPlaceholder={t('listing.filters.yearFrom')}
          toPlaceholder={t('listing.filters.yearTo')}
          fromValue={values.yearMin ?? ''}
          toValue={values.yearMax ?? ''}
          onFromChange={(v) => set('yearMin', v)}
          onToChange={(v) => set('yearMax', v)}
        />
      </div>
    </div>
  );
}
