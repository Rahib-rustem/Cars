'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Button, Input, Select, cn } from '@/design-system';
import { FUEL_TYPE_LABELS, CONDITION_LABELS, TRANSMISSION_LABELS } from '@cars/shared';
import { useI18n } from '@/shared/contexts/I18nContext';
import { Modal } from '@cars/ui/overlays';
import { ChevronDownIcon, FilterIcon, SearchIcon, XIcon } from '@cars/ui/icons';
import { vehicleCatalogApi } from '@/modules/dashboard/services/vehicleCatalogApi';
import { FilterSuggestInput } from './FilterSuggestInput';
import {
  AVAILABILITY_OPTIONS,
  BODY_TYPE_OPTIONS,
  POPULAR_CITIES,
  POPULAR_MAKES_FALLBACK,
  SORT_OPTIONS,
  buildSearchParams,
  countActiveFilters,
  getActiveFilterChips,
  paramsKeyFrom,
  removeFilterGroup,
  type CarFilterValues,
} from './carFilterUtils';

const fuelOptions = Object.entries(FUEL_TYPE_LABELS).map(([v, l]) => ({ value: v, label: l }));
const transmissionOptions = Object.entries(TRANSMISSION_LABELS).map(([v, l]) => ({ value: v, label: l }));

interface CarFiltersProps {
  initialParams: Record<string, string>;
  basePath?: '/' | '/cars';
}

/** turbo.az-style connected segment group */
function SegmentedControl({
  options,
  value,
  onChange,
  className,
  size = 'md',
}: {
  options: { value: string; label: string; badge?: string }[];
  value: string;
  onChange: (value: string) => void;
  className?: string;
  size?: 'md' | 'sm';
}) {
  return (
    <div
      role="group"
      className={cn(
        'inline-flex w-full overflow-hidden rounded-lg border border-gray-300 bg-white',
        className,
      )}
    >
      {options.map((opt, i) => {
        const active = value === opt.value;
        return (
          <button
            key={opt.value || 'all'}
            type="button"
            onClick={() => onChange(opt.value)}
            className={cn(
              'relative flex h-10 flex-1 items-center justify-center whitespace-nowrap font-semibold transition-colors',
              size === 'md' ? 'px-2.5 text-xs' : 'px-2 text-[11px]',
              i > 0 && 'border-l border-gray-300',
              active
                ? 'bg-primary-600 text-white'
                : 'bg-white text-gray-700 hover:bg-gray-50',
            )}
          >
            {opt.label}
            {opt.badge && (
              <span
                className={cn(
                  'ml-1 inline-flex rounded px-1 py-px text-[9px] font-bold uppercase leading-none',
                  active ? 'bg-white/25 text-white' : 'bg-emerald-500 text-white',
                )}
              >
                {opt.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/** Same-height toggle as turbo Kredit / Barter chips */
function FilterToggle({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'h-10 shrink-0 rounded-lg border px-3.5 text-xs font-semibold transition',
        active
          ? 'border-primary-600 bg-primary-600 text-white'
          : 'border-gray-300 bg-white text-gray-700 hover:border-gray-400 hover:bg-gray-50',
      )}
    >
      {children}
    </button>
  );
}

function FieldLabel({ children }: { children: React.ReactNode }) {
  return <p className="mb-1.5 text-sm font-medium text-gray-700">{children}</p>;
}

/** Dual min/max inputs sharing one label — turbo price/year pattern */
function RangeInputs({
  label,
  fromPlaceholder,
  toPlaceholder,
  fromValue,
  toValue,
  onFromChange,
  onToChange,
}: {
  label: string;
  fromPlaceholder: string;
  toPlaceholder: string;
  fromValue: string;
  toValue: string;
  onFromChange: (v: string) => void;
  onToChange: (v: string) => void;
}) {
  return (
    <div>
      <FieldLabel>{label}</FieldLabel>
      <div className="grid grid-cols-2 gap-1.5">
        <Input
          type="number"
          placeholder={fromPlaceholder}
          value={fromValue}
          onChange={(e) => onFromChange(e.target.value)}
          className="h-10"
          aria-label={fromPlaceholder}
        />
        <Input
          type="number"
          placeholder={toPlaceholder}
          value={toValue}
          onChange={(e) => onToChange(e.target.value)}
          className="h-10"
          aria-label={toPlaceholder}
        />
      </div>
    </div>
  );
}

export function CarFilters({ initialParams, basePath = '/' }: CarFiltersProps) {
  const router = useRouter();
  const { t } = useI18n();
  const [values, setValues] = useState<CarFilterValues>({ ...initialParams });
  const [makeId, setMakeId] = useState('');
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [popularMakes, setPopularMakes] = useState<string[]>([...POPULAR_MAKES_FALLBACK]);

  const paramsKey = useMemo(() => paramsKeyFrom(initialParams), [initialParams]);
  const initialParamsRef = useRef(initialParams);
  initialParamsRef.current = initialParams;

  useEffect(() => {
    setValues({ ...initialParamsRef.current });
    setAdvancedOpen(false);
  }, [paramsKey]);

  useEffect(() => {
    vehicleCatalogApi
      .popularMakes()
      .then((res) => {
        const names = (res.data ?? []).map((m) => m.name).filter(Boolean);
        if (names.length) setPopularMakes(names.slice(0, 12));
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const make = values.make?.trim();
    if (!make) {
      setMakeId('');
      return;
    }
    let cancelled = false;
    vehicleCatalogApi
      .searchMakes(make, 5)
      .then((res) => {
        if (cancelled) return;
        const exact = (res.data ?? []).find((m) => m.name.toLowerCase() === make.toLowerCase());
        setMakeId(exact?.id ?? res.data?.[0]?.id ?? '');
      })
      .catch(() => {
        if (!cancelled) setMakeId('');
      });
    return () => {
      cancelled = true;
    };
  }, [values.make]);

  const set = (key: string, val: string) => setValues((prev) => ({ ...prev, [key]: val }));

  const navigate = useCallback(
    (next: CarFilterValues) => {
      const qs = buildSearchParams(next).toString();
      router.push(qs ? `${basePath}?${qs}` : basePath);
    },
    [basePath, router],
  );

  const apply = useCallback(
    (next?: CarFilterValues) => {
      navigate(next ?? values);
      setMobileOpen(false);
    },
    [navigate, values],
  );

  const reset = useCallback(() => {
    setValues({});
    setMakeId('');
    setAdvancedOpen(false);
    setMobileOpen(false);
    router.push(basePath);
  }, [basePath, router]);

  const activeCount = countActiveFilters(values);

  const bodyLabels = useMemo(() => {
    const map: Record<string, string> = {};
    for (const opt of BODY_TYPE_OPTIONS) {
      map[opt.value] = t(opt.labelKey as Parameters<typeof t>[0]);
    }
    return map;
  }, [t]);

  const chips = getActiveFilterChips(values, {
    make: t('car.make'),
    model: t('car.model'),
    year: t('car.year'),
    price: t('car.price'),
    mileage: t('car.mileage'),
    fuel: t('car.fuel'),
    transmission: t('car.transmission'),
    condition: t('car.condition'),
    body: t('car.body'),
    location: t('car.location'),
    availabilityInStock: t('listing.filters.availabilityInStock'),
    availabilityByOrder: t('listing.filters.availabilityByOrder'),
    credit: t('listing.filters.credit'),
    barter: t('listing.filters.barter'),
    fuelLabels: FUEL_TYPE_LABELS,
    transmissionLabels: TRANSMISSION_LABELS,
    conditionLabels: CONDITION_LABELS,
    bodyLabels,
  });

  const advancedActiveCount = [
    values.mileageMax,
    values.fuelType,
    values.transmission,
    values.sort && values.sort !== 'createdAt,desc' ? values.sort : '',
  ].filter((v) => Boolean(v?.trim())).length;

  const conditionOptions = [
    { value: '', label: t('listing.filters.conditionAll') },
    { value: 'NEW', label: t('listing.filters.conditionNew') },
    { value: 'USED', label: t('listing.filters.conditionUsed') },
  ];

  const availabilityOptions = AVAILABILITY_OPTIONS.map((o) => ({
    value: o.value,
    label: t(o.labelKey as Parameters<typeof t>[0]),
    badge: o.value === 'true' ? t('listing.filters.newBadge') : undefined,
  }));

  const sortValue = values.sort || 'createdAt,desc';

  const filterPanel = (
    <>
      {/* Row 1 — Marka · Model · Vəziyyət · Şəhər */}
      <div className="grid grid-cols-1 items-end gap-2.5 sm:grid-cols-2 xl:grid-cols-12">
        <div className="xl:col-span-3">
          <FilterSuggestInput
            mode="make"
            label={t('car.make')}
            placeholder={t('listing.filters.makePlaceholder')}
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
        <div className="xl:col-span-3">
          <FilterSuggestInput
            mode="model"
            makeId={makeId}
            disabled={!values.make?.trim()}
            label={t('car.model')}
            placeholder={
              values.make?.trim()
                ? t('listing.filters.modelPlaceholder')
                : t('listing.filters.selectMakeFirst')
            }
            value={values.model ?? ''}
            onChange={(name) => set('model', name)}
          />
        </div>
        <div className="xl:col-span-3">
          <FieldLabel>{t('car.condition')}</FieldLabel>
          <SegmentedControl
            value={values.condition ?? ''}
            onChange={(v) => set('condition', v)}
            options={conditionOptions}
          />
        </div>
        <div className="xl:col-span-3">
          <Select
            label={t('car.location')}
            options={POPULAR_CITIES.map((c) => ({ value: c, label: c }))}
            value={values.location ?? ''}
            onChange={(e) => set('location', e.target.value)}
            placeholder={t('listing.filters.anyCity')}
          />
        </div>
      </div>

      {/* Row 2 — Qiymət · Kredit/Barter · Ban · İl */}
      <div className="mt-2.5 grid grid-cols-1 items-end gap-2.5 sm:grid-cols-2 xl:grid-cols-12">
        <div className="xl:col-span-3">
          <RangeInputs
            label={t('car.price')}
            fromPlaceholder={t('listing.filters.priceFrom')}
            toPlaceholder={t('listing.filters.priceTo')}
            fromValue={values.priceMin ?? ''}
            toValue={values.priceMax ?? ''}
            onFromChange={(v) => set('priceMin', v)}
            onToChange={(v) => set('priceMax', v)}
          />
        </div>
        <div className="flex items-end gap-1.5 xl:col-span-2">
          <FilterToggle
              active={values.creditAvailable === 'true'}
              onClick={() =>
                setValues((prev) => {
                  const next = { ...prev };
                  if (next.creditAvailable === 'true') delete next.creditAvailable;
                  else next.creditAvailable = 'true';
                  return next;
                })
              }
            >
              {t('listing.filters.credit')}
            </FilterToggle>
            <FilterToggle
              active={values.barterPossible === 'true'}
              onClick={() =>
                setValues((prev) => {
                  const next = { ...prev };
                  if (next.barterPossible === 'true') delete next.barterPossible;
                  else next.barterPossible = 'true';
                  return next;
                })
              }
            >
              {t('listing.filters.barter')}
            </FilterToggle>
        </div>
        <div className="xl:col-span-3">
          <Select
            label={t('car.body')}
            options={BODY_TYPE_OPTIONS.map((o) => ({
              value: o.value,
              label: t(o.labelKey as Parameters<typeof t>[0]),
            }))}
            value={values.bodyType ?? ''}
            onChange={(e) => set('bodyType', e.target.value)}
            placeholder={t('common.all')}
          />
        </div>
        <div className="xl:col-span-4">
          <RangeInputs
            label={t('car.year')}
            fromPlaceholder={t('listing.filters.yearFrom')}
            toPlaceholder={t('listing.filters.yearTo')}
            fromValue={values.yearMin ?? ''}
            toValue={values.yearMax ?? ''}
            onFromChange={(v) => set('yearMin', v)}
            onToChange={(v) => set('yearMax', v)}
          />
        </div>
      </div>

      {/* Row 3 — Mövcudluq · actions · CTA */}
      <div className="mt-3 flex flex-col gap-3 border-t border-gray-200/80 pt-3 xl:flex-row xl:items-center">
        <div className="w-full xl:max-w-md">
          <SegmentedControl
            size="sm"
            value={values.availableByOrder ?? ''}
            onChange={(v) => {
              setValues((prev) => {
                const next = { ...prev };
                if (!v) delete next.availableByOrder;
                else next.availableByOrder = v;
                return next;
              });
            }}
            options={availabilityOptions}
          />
        </div>

        <div className="flex flex-1 flex-wrap items-center justify-end gap-2">
          {activeCount > 0 && (
            <button
              type="button"
              onClick={reset}
              className="px-2 text-xs font-semibold text-gray-500 underline-offset-2 hover:text-gray-800 hover:underline"
            >
              {t('listing.filters.reset')}
            </button>
          )}
          <button
            type="button"
            onClick={() => setAdvancedOpen((v) => !v)}
            className={cn(
              'inline-flex items-center gap-1 px-2 text-xs font-semibold transition',
              advancedOpen || advancedActiveCount > 0
                ? 'text-primary-700'
                : 'text-primary-600 hover:text-primary-800',
            )}
          >
            {t('listing.filters.more')}
            {advancedActiveCount > 0 ? ` · ${advancedActiveCount}` : ''}
            <ChevronDownIcon
              size={14}
              className={cn('transition-transform duration-200', advancedOpen && 'rotate-180')}
            />
          </button>
          <Button type="submit" size="md" leftIcon={<SearchIcon size={16} />} className="min-w-[10.5rem]">
            {t('listing.filters.showResults')}
            {activeCount > 0 ? ` · ${activeCount}` : ''}
          </Button>
        </div>
      </div>

      {advancedOpen && (
        <div className="mt-3 space-y-4 rounded-lg border border-gray-200 bg-white/70 p-3">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Select
              label={t('listing.filters.sort')}
              options={SORT_OPTIONS.map((o) => ({
                value: o.value,
                label: t(o.labelKey as Parameters<typeof t>[0]),
              }))}
              value={sortValue}
              onChange={(e) => set('sort', e.target.value)}
            />
            <Select
              label={t('car.fuel')}
              options={fuelOptions}
              value={values.fuelType ?? ''}
              onChange={(e) => set('fuelType', e.target.value)}
              placeholder={t('common.all')}
            />
            <Select
              label={t('car.transmission')}
              options={transmissionOptions}
              value={values.transmission ?? ''}
              onChange={(e) => set('transmission', e.target.value)}
              placeholder={t('common.all')}
            />
            <Input
              label={t('listing.filters.maxMileage')}
              type="number"
              placeholder="150000"
              value={values.mileageMax ?? ''}
              onChange={(e) => set('mileageMax', e.target.value)}
            />
          </div>

          <div>
            <FieldLabel>{t('listing.filters.popularMakes')}</FieldLabel>
            <div className="flex gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {popularMakes.map((make) => (
                <button
                  key={make}
                  type="button"
                  onClick={() => {
                    const next: CarFilterValues = { ...values, make };
                    if (values.make !== make) delete next.model;
                    setValues(next);
                    apply(next);
                  }}
                  className={cn(
                    'shrink-0 rounded-lg border px-3 py-1.5 text-xs font-semibold transition',
                    values.make === make
                      ? 'border-primary-600 bg-primary-600 text-white'
                      : 'border-gray-300 bg-white text-gray-700 hover:border-gray-400',
                  )}
                >
                  {make}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {chips.length > 0 && (
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
          {chips.map((chip) => (
            <button
              key={chip.key + chip.label}
              type="button"
              onClick={() => {
                const next = removeFilterGroup(values, chip.key);
                setValues(next);
                apply(next);
              }}
              className="inline-flex items-center gap-1 rounded-full border border-primary-200 bg-primary-50 px-2.5 py-1 text-xs font-semibold text-primary-900 transition hover:bg-primary-100"
            >
              {chip.label}
              <XIcon size={12} />
            </button>
          ))}
          <button
            type="button"
            onClick={reset}
            className="text-xs font-semibold text-gray-500 underline-offset-2 hover:text-gray-800 hover:underline"
          >
            {t('listing.filters.reset')}
          </button>
        </div>
      )}
    </>
  );

  return (
    <section className="border-b border-gray-200 bg-gray-50">
      <div className="mx-auto max-w-7xl px-4 py-3 sm:px-6 sm:py-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            apply();
          }}
          className="hidden rounded-xl border border-gray-200 bg-[#f3f4f6] p-3.5 shadow-sm lg:block"
        >
          {filterPanel}
        </form>

        {/* Mobile compact bar */}
        <div className="flex items-center gap-2 lg:hidden">
          <Button
            type="button"
            variant="secondary"
            className="flex-1"
            leftIcon={<FilterIcon size={16} />}
            onClick={() => setMobileOpen(true)}
          >
            {t('action.filter')}
            {activeCount > 0 ? ` (${activeCount})` : ''}
          </Button>
          <Button type="button" className="flex-1" leftIcon={<SearchIcon size={16} />} onClick={() => apply()}>
            {t('listing.filters.showResults')}
          </Button>
        </div>

        {chips.length > 0 && (
          <div className="mt-2 flex gap-1.5 overflow-x-auto lg:hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {chips.map((chip) => (
              <button
                key={chip.key + chip.label}
                type="button"
                onClick={() => {
                  const next = removeFilterGroup(values, chip.key);
                  setValues(next);
                  apply(next);
                }}
                className="inline-flex shrink-0 items-center gap-1 rounded-full border border-primary-200 bg-primary-50 px-2.5 py-1 text-xs font-semibold text-primary-900"
              >
                {chip.label}
                <XIcon size={12} />
              </button>
            ))}
          </div>
        )}
      </div>

      <Modal
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        title={t('listing.filters.mobileTitle')}
        className="max-h-[92dvh] max-w-lg"
        bodyClassName="px-4 py-4"
      >
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <FilterSuggestInput
              mode="make"
              label={t('car.make')}
              placeholder={t('listing.filters.makePlaceholder')}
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
                values.make?.trim()
                  ? t('listing.filters.modelPlaceholder')
                  : t('listing.filters.selectMakeFirst')
              }
              value={values.model ?? ''}
              onChange={(name) => set('model', name)}
            />
          </div>

          <div>
            <FieldLabel>{t('car.condition')}</FieldLabel>
            <SegmentedControl
              value={values.condition ?? ''}
              onChange={(v) => set('condition', v)}
              options={conditionOptions}
            />
          </div>

          <div>
            <FieldLabel>{t('listing.filters.availability')}</FieldLabel>
            <SegmentedControl
              value={values.availableByOrder ?? ''}
              onChange={(v) => {
                setValues((prev) => {
                  const next = { ...prev };
                  if (!v) delete next.availableByOrder;
                  else next.availableByOrder = v;
                  return next;
                });
              }}
              options={availabilityOptions}
            />
          </div>

          <div className="flex gap-1.5">
            <FilterToggle
              active={values.creditAvailable === 'true'}
              onClick={() =>
                setValues((prev) => {
                  const next = { ...prev };
                  if (next.creditAvailable === 'true') delete next.creditAvailable;
                  else next.creditAvailable = 'true';
                  return next;
                })
              }
            >
              {t('listing.filters.credit')}
            </FilterToggle>
            <FilterToggle
              active={values.barterPossible === 'true'}
              onClick={() =>
                setValues((prev) => {
                  const next = { ...prev };
                  if (next.barterPossible === 'true') delete next.barterPossible;
                  else next.barterPossible = 'true';
                  return next;
                })
              }
            >
              {t('listing.filters.barter')}
            </FilterToggle>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Select
              label={t('car.location')}
              options={POPULAR_CITIES.map((c) => ({ value: c, label: c }))}
              value={values.location ?? ''}
              onChange={(e) => set('location', e.target.value)}
              placeholder={t('listing.filters.anyCity')}
            />
            <Select
              label={t('car.body')}
              options={BODY_TYPE_OPTIONS.map((o) => ({
                value: o.value,
                label: t(o.labelKey as Parameters<typeof t>[0]),
              }))}
              value={values.bodyType ?? ''}
              onChange={(e) => set('bodyType', e.target.value)}
              placeholder={t('common.all')}
            />
            <RangeInputs
              label={t('car.price')}
              fromPlaceholder={t('listing.filters.priceFrom')}
              toPlaceholder={t('listing.filters.priceTo')}
              fromValue={values.priceMin ?? ''}
              toValue={values.priceMax ?? ''}
              onFromChange={(v) => set('priceMin', v)}
              onToChange={(v) => set('priceMax', v)}
            />
            <RangeInputs
              label={t('car.year')}
              fromPlaceholder={t('listing.filters.yearFrom')}
              toPlaceholder={t('listing.filters.yearTo')}
              fromValue={values.yearMin ?? ''}
              toValue={values.yearMax ?? ''}
              onFromChange={(v) => set('yearMin', v)}
              onToChange={(v) => set('yearMax', v)}
            />
            <Select
              label={t('car.fuel')}
              options={fuelOptions}
              value={values.fuelType ?? ''}
              onChange={(e) => set('fuelType', e.target.value)}
              placeholder={t('common.all')}
            />
            <Select
              label={t('car.transmission')}
              options={transmissionOptions}
              value={values.transmission ?? ''}
              onChange={(e) => set('transmission', e.target.value)}
              placeholder={t('common.all')}
            />
            <Select
              label={t('listing.filters.sort')}
              options={SORT_OPTIONS.map((o) => ({
                value: o.value,
                label: t(o.labelKey as Parameters<typeof t>[0]),
              }))}
              value={sortValue}
              onChange={(e) => set('sort', e.target.value)}
            />
            <Input
              label={t('listing.filters.maxMileage')}
              type="number"
              value={values.mileageMax ?? ''}
              onChange={(e) => set('mileageMax', e.target.value)}
            />
          </div>
        </div>
        <div className="mt-6 flex gap-2 border-t border-gray-200 pt-4">
          <Button type="button" variant="secondary" className="flex-1" onClick={reset}>
            {t('listing.filters.reset')}
          </Button>
          <Button type="button" className="flex-1" onClick={() => apply()}>
            {t('listing.filters.showResults')}
          </Button>
        </div>
      </Modal>
    </section>
  );
}
