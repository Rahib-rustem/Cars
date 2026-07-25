'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { VehicleMeta } from '@cars/types';
import { Button, Input, Select, cn } from '@/design-system';
import {
  FUEL_TYPE_LABELS,
  TRANSMISSION_LABELS,
  CONDITION_LABELS,
  fuelTypeKey,
  transmissionTypeKey,
  conditionTypeKey,
} from '@cars/shared';
import type { CarCondition, FuelType, Transmission } from '@cars/types';
import { useI18n } from '@/shared/contexts/I18nContext';
import { localizeHref } from '@/shared/i18n/localizeHref';
import { Modal } from '@cars/ui/overlays';
import { ColorSelect } from '@cars/ui/color-picker';
import { ChevronDownIcon, FilterIcon, SearchIcon, XIcon } from '@cars/ui/icons';
import { vehicleCatalogApi } from '@/modules/dashboard/services/vehicleCatalogApi';
import { FilterSuggestInput } from './FilterSuggestInput';
import {
  PUBLIC_ORDER_LISTINGS_ENABLED,
  PUBLIC_SHOWROOM_PROGRAM_ENABLED,
} from '@cars/shared/product';
import {
  AVAILABILITY_OPTIONS,
  BODY_TYPE_OPTIONS,
  POPULAR_CITIES,
  POPULAR_MAKES_FALLBACK,
  SELLER_TYPE_OPTIONS,
  SORT_OPTIONS,
  countActiveFilters,
  countAdvancedFilters,
  getActiveFilterChips,
  normalizeFilterParams,
  paramsKeyFrom,
  parseExtrasParam,
  removeFilterGroup,
  resolveFilterHref,
  toggleExtraValue,
  type CarFilterValues,
} from './carFilterUtils';

interface CarFiltersProps {
  initialParams: Record<string, string | string[] | undefined>;
  basePath?: '/' | '/elanlar';
}

/** marketplace-style connected segment group */
function SegmentedControl({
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
        'inline-flex w-full overflow-hidden rounded-lg border border-gray-200 bg-white',
        className,
      )}
    >
      {options.map((opt, i) => {
        const active = value === opt.value;
        return (
          <Button
            key={opt.value || 'all'}
            type="button"
            variant={active ? 'primary' : 'ghost'}
            onClick={() => onChange(opt.value)}
            className={cn(
              'relative h-10 flex-1 rounded-none font-semibold shadow-none',
              size === 'md' ? 'px-2.5 text-xs' : 'px-2 text-[11px]',
              i > 0 && 'border-l border-gray-200',
              active
                ? 'bg-primary-600 text-white hover:bg-primary-700'
                : 'bg-white text-gray-700 hover:bg-gray-50',
            )}
          >
            {opt.label}
          </Button>
        );
      })}
    </div>
  );
}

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
    <Button
      type="button"
      variant={active ? 'primary' : 'secondary'}
      onClick={onClick}
      className={cn(
        'h-10 shrink-0 px-3.5 text-xs font-semibold',
        active ? 'border-primary-600' : 'border-gray-300',
      )}
    >
      {children}
    </Button>
  );
}

function FieldLabel({ children }: { children: React.ReactNode }) {
  return <p className="mb-1 text-[13px] font-medium text-gray-700">{children}</p>;
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-gray-500">
      {children}
    </h3>
  );
}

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

/** Label-less min/max pair for the dense advanced grid */
function CompactRange({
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
    <div className="grid grid-cols-2 gap-1" role="group" aria-label={groupLabel}>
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
  );
}

function AdvancedFiltersPanel({
  values,
  set,
  setValues,
  apply,
  meta,
  popularMakes,
  sortValue,
}: {
  values: CarFilterValues;
  set: (key: string, val: string) => void;
  setValues: React.Dispatch<React.SetStateAction<CarFilterValues>>;
  apply: (next?: CarFilterValues) => void;
  meta: VehicleMeta | null;
  popularMakes: string[];
  sortValue: string;
}) {
  const { t } = useI18n();
  const selectedExtras = parseExtrasParam(values.extras);
  const colorOptions = (meta?.colors ?? []).map((c) => ({ id: c.id, hex: c.hex, label: c.name }));
  const drivetrainOptions = (meta?.gears ?? []).map((g) => ({ value: g.name, label: g.name }));
  const marketOptions = (meta?.markets ?? []).map((m) => ({ value: m.id, label: m.name }));
  const seatOptions = (meta?.seats ?? []).map((s) => ({ value: s.name, label: s.name }));
  const extrasOptions = meta?.extras ?? [];

  const fuelOptions = (Object.keys(FUEL_TYPE_LABELS) as FuelType[]).map((v) => ({
    value: v,
    label: t(fuelTypeKey(v)),
  }));
  const transmissionOptions = (Object.keys(TRANSMISSION_LABELS) as Transmission[]).map((v) => ({
    value: v,
    label: t(transmissionTypeKey(v)),
  }));

  const sellerOptions = SELLER_TYPE_OPTIONS
    .filter((o) => PUBLIC_SHOWROOM_PROGRAM_ENABLED || o.value !== 'dealer')
    .map((o) => ({
      value: o.value,
      label: t(o.labelKey as Parameters<typeof t>[0]),
    }));

  return (
    <div className="space-y-3">
      {/* Dense label-less grid — field names live in placeholders */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
        <ColorSelect
          aria-label={t('car.color')}
          options={colorOptions}
          value={values.color ?? ''}
          onChange={(color) => set('color', color)}
          placeholder={t('car.color')}
          clearLabel={t('common.all')}
        />
        <Select
          aria-label={t('car.body')}
          options={BODY_TYPE_OPTIONS.map((o) => ({
            value: o.value,
            label: t(o.labelKey as Parameters<typeof t>[0]),
          }))}
          value={values.bodyType ?? ''}
          onChange={(e) => set('bodyType', e.target.value)}
          placeholder={t('car.body')}
        />
        <Select
          aria-label={t('car.fuel')}
          options={fuelOptions}
          value={values.fuelType ?? ''}
          onChange={(e) => set('fuelType', e.target.value)}
          placeholder={t('car.fuel')}
        />
        <Select
          aria-label={t('car.transmission')}
          options={transmissionOptions}
          value={values.transmission ?? ''}
          onChange={(e) => set('transmission', e.target.value)}
          placeholder={t('car.transmission')}
        />
        <Select
          aria-label={t('car.drivetrain')}
          options={drivetrainOptions}
          value={values.drivetrain ?? ''}
          onChange={(e) => set('drivetrain', e.target.value)}
          placeholder={t('car.drivetrain')}
        />
        <Select
          aria-label={t('car.seats')}
          options={seatOptions}
          value={values.seats ?? ''}
          onChange={(e) => set('seats', e.target.value)}
          placeholder={t('car.seats')}
        />
      </div>

      {/* Ranges get a full 1/3 column so min/max placeholders stay readable */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
        <CompactRange
          groupLabel={t('car.engine')}
          fromPlaceholder={t('listing.filters.engineFrom')}
          toPlaceholder={t('listing.filters.engineTo')}
          fromValue={values.engineSizeMin ?? ''}
          toValue={values.engineSizeMax ?? ''}
          onFromChange={(v) => set('engineSizeMin', v)}
          onToChange={(v) => set('engineSizeMax', v)}
        />
        <CompactRange
          groupLabel={t('car.hp')}
          fromPlaceholder={t('listing.filters.powerFrom')}
          toPlaceholder={t('listing.filters.powerTo')}
          fromValue={values.horsepowerMin ?? ''}
          toValue={values.horsepowerMax ?? ''}
          onFromChange={(v) => set('horsepowerMin', v)}
          onToChange={(v) => set('horsepowerMax', v)}
        />
        <CompactRange
          groupLabel={t('car.mileage')}
          fromPlaceholder={t('listing.filters.mileageFrom')}
          toPlaceholder={t('listing.filters.mileageTo')}
          fromValue={values.mileageMin ?? ''}
          toValue={values.mileageMax ?? ''}
          onFromChange={(v) => set('mileageMin', v)}
          onToChange={(v) => set('mileageMax', v)}
        />
        <Select
          aria-label={t('listing.filters.market')}
          options={marketOptions}
          value={values.marketId ?? ''}
          onChange={(e) => set('marketId', e.target.value)}
          placeholder={t('listing.filters.market')}
        />
        <Select
          aria-label={t('listing.filters.sort')}
          options={SORT_OPTIONS.map((o) => ({
            value: o.value,
            label: t(o.labelKey as Parameters<typeof t>[0]),
          }))}
          value={sortValue}
          onChange={(e) => set('sort', e.target.value)}
        />
        <SegmentedControl
          size="sm"
          value={values.sellerType ?? ''}
          onChange={(v) => set('sellerType', v)}
          options={sellerOptions}
        />
      </div>

      {extrasOptions.length > 0 && (
        <section className="border-t border-gray-100 pt-3.5">
          <SectionTitle>{t('listing.filters.sectionExtras')}</SectionTitle>
          <div className="flex flex-wrap gap-1.5">
            {extrasOptions.map((opt) => {
              const active = selectedExtras.includes(opt.id);
              return (
                <Button
                  key={opt.id}
                  type="button"
                  variant={active ? 'primary' : 'secondary'}
                  onClick={() =>
                    setValues((prev) => {
                      const next = { ...prev };
                      const extras = toggleExtraValue(prev.extras, opt.id);
                      if (extras) next.extras = extras;
                      else delete next.extras;
                      return next;
                    })
                  }
                  className={cn(
                    'h-auto rounded-full border px-3 py-1.5 text-xs font-semibold shadow-none',
                    active
                      ? 'border-primary-600'
                      : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50',
                  )}
                >
                  {opt.name}
                </Button>
              );
            })}
          </div>
        </section>
      )}

      <section className="border-t border-gray-100 pt-3.5">
        <FieldLabel>{t('listing.filters.popularMakes')}</FieldLabel>
        <div className="flex gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {popularMakes.map((make) => (
            <Button
              key={make}
              type="button"
              variant={values.make === make ? 'primary' : 'secondary'}
              onClick={() => {
                const next: CarFilterValues = { ...values, make };
                if (values.make !== make) delete next.model;
                setValues(next);
                apply(next);
              }}
              className={cn(
                'h-auto shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold shadow-none',
                values.make === make ? 'border-primary-600' : 'border-gray-200 hover:border-gray-300',
              )}
            >
              {make}
            </Button>
          ))}
        </div>
      </section>
    </div>
  );
}

export function CarFilters({ initialParams, basePath = '/' }: CarFiltersProps) {
  const router = useRouter();
  const { t, locale } = useI18n();
  const normalizedInitial = useMemo(() => normalizeFilterParams(initialParams), [initialParams]);
  const [values, setValues] = useState<CarFilterValues>(normalizedInitial);
  const [makeId, setMakeId] = useState('');
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [popularMakes, setPopularMakes] = useState<string[]>([...POPULAR_MAKES_FALLBACK]);
  const [meta, setMeta] = useState<VehicleMeta | null>(null);

  const paramsKey = useMemo(() => paramsKeyFrom(normalizedInitial), [normalizedInitial]);
  const initialParamsRef = useRef(normalizedInitial);
  initialParamsRef.current = normalizedInitial;

  useEffect(() => {
    setValues({ ...initialParamsRef.current });
    setAdvancedOpen(false);
  }, [paramsKey]);

  // Defer catalog enrichment until after first paint / idle — chrome stays instant.
  useEffect(() => {
    let cancelled = false;
    const load = () => {
      if (cancelled) return;
      void vehicleCatalogApi
        .popularMakes()
        .then((res) => {
          if (cancelled) return;
          const names = (res.data ?? []).map((m) => m.name).filter(Boolean);
          if (names.length) setPopularMakes(names.slice(0, 12));
        })
        .catch(() => {});
      void vehicleCatalogApi
        .meta()
        .then((res) => {
          if (cancelled) return;
          if (res.data) setMeta(res.data);
        })
        .catch(() => {});
    };

    let idleId: number | undefined;
    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
      idleId = window.requestIdleCallback(load, { timeout: 1500 });
    } else {
      timeoutId = setTimeout(load, 200);
    }

    return () => {
      cancelled = true;
      if (idleId != null && typeof window !== 'undefined' && 'cancelIdleCallback' in window) {
        window.cancelIdleCallback(idleId);
      }
      if (timeoutId != null) clearTimeout(timeoutId);
    };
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
      router.push(localizeHref(locale, resolveFilterHref(basePath, next)));
    },
    [basePath, locale, router],
  );

  const apply = useCallback(
    (next?: CarFilterValues) => {
      navigate(next ?? values);
      setMobileOpen(false);
      setAdvancedOpen(false);
    },
    [navigate, values],
  );

  const reset = useCallback(() => {
    setValues({});
    setMakeId('');
    setAdvancedOpen(false);
    setMobileOpen(false);
    router.push(localizeHref(locale, basePath));
  }, [basePath, locale, router]);

  const activeCount = countActiveFilters(values);
  const advancedActiveCount = countAdvancedFilters(values);

  const bodyLabels = useMemo(() => {
    const map: Record<string, string> = {};
    for (const opt of BODY_TYPE_OPTIONS) {
      map[opt.value] = t(opt.labelKey as Parameters<typeof t>[0]);
    }
    return map;
  }, [t]);

  const marketLabel = useMemo(() => {
    if (!values.marketId) return t('listing.filters.market');
    const found = meta?.markets?.find((m) => m.id === values.marketId);
    return found ? `${t('listing.filters.market')}: ${found.name}` : t('listing.filters.market');
  }, [meta?.markets, t, values.marketId]);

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
    color: t('car.color'),
    drivetrain: t('car.drivetrain'),
    engine: t('car.engine'),
    power: t('car.hp'),
    seats: t('car.seats'),
    market: marketLabel,
    sellerDealers: t('listing.filters.sellerDealers'),
    sellerPrivate: t('listing.filters.sellerPrivate'),
    extras: t('car.extras'),
    fuelLabels: Object.fromEntries(
      (Object.keys(FUEL_TYPE_LABELS) as FuelType[]).map((v) => [v, t(fuelTypeKey(v))]),
    ),
    transmissionLabels: Object.fromEntries(
      (Object.keys(TRANSMISSION_LABELS) as Transmission[]).map((v) => [v, t(transmissionTypeKey(v))]),
    ),
    conditionLabels: Object.fromEntries(
      (Object.keys(CONDITION_LABELS) as CarCondition[]).map((v) => [v, t(conditionTypeKey(v))]),
    ),
    bodyLabels,
  });

  const conditionOptions = [
    { value: '', label: t('listing.filters.conditionAll') },
    { value: 'NEW', label: t('listing.filters.conditionNew') },
    { value: 'USED', label: t('listing.filters.conditionUsed') },
  ];

  const availabilityOptions = AVAILABILITY_OPTIONS.map((o) => ({
    value: o.value,
    label: t(o.labelKey as Parameters<typeof t>[0]),
  }));

  const sortValue = values.sort || 'createdAt,desc';

  const toggleCredit = () =>
    setValues((prev) => {
      const next = { ...prev };
      if (next.creditAvailable === 'true') delete next.creditAvailable;
      else next.creditAvailable = 'true';
      return next;
    });

  const toggleBarter = () =>
    setValues((prev) => {
      const next = { ...prev };
      if (next.barterPossible === 'true') delete next.barterPossible;
      else next.barterPossible = 'true';
      return next;
    });

  const setAvailability = (v: string) =>
    setValues((prev) => {
      const next = { ...prev };
      if (!v) delete next.availableByOrder;
      else next.availableByOrder = v;
      return next;
    });

  const advancedPanel = (
    <AdvancedFiltersPanel
      values={values}
      set={set}
      setValues={setValues}
      apply={apply}
      meta={meta}
      popularMakes={popularMakes}
      sortValue={sortValue}
    />
  );

  const filterPanel = (
    <>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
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
        <Select
          label={t('car.location')}
          options={POPULAR_CITIES.map((c) => ({ value: c, label: c }))}
          value={values.location ?? ''}
          onChange={(e) => set('location', e.target.value)}
          placeholder={t('listing.filters.anyCity')}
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
      </div>

      <div className="mt-3 flex flex-col gap-3 border-t border-gray-200/80 pt-3 xl:flex-row xl:items-end xl:gap-4">
        <div className="min-w-0 flex-1">
          <FieldLabel>{t('car.condition')}</FieldLabel>
          <SegmentedControl
            value={values.condition ?? ''}
            onChange={(v) => set('condition', v)}
            options={conditionOptions}
          />
        </div>
        {PUBLIC_ORDER_LISTINGS_ENABLED && (
          <div className="min-w-0 flex-[1.15]">
            <FieldLabel>{t('listing.filters.availability')}</FieldLabel>
            <SegmentedControl
              size="sm"
              value={values.availableByOrder ?? ''}
              onChange={setAvailability}
              options={availabilityOptions}
            />
          </div>
        )}
        <div className="flex shrink-0 items-end gap-1.5">
          <FilterToggle active={values.creditAvailable === 'true'} onClick={toggleCredit}>
            {t('listing.filters.credit')}
          </FilterToggle>
          <FilterToggle active={values.barterPossible === 'true'} onClick={toggleBarter}>
            {t('listing.filters.barter')}
          </FilterToggle>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <Button
          type="button"
          variant="link"
          onClick={() => setAdvancedOpen((v) => !v)}
          className={cn(
            'inline-flex h-auto items-center gap-1 px-0 text-xs font-semibold',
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
        </Button>

        <div className="flex flex-wrap items-center gap-2">
          {activeCount > 0 && (
            <Button
              type="button"
              variant="link"
              onClick={reset}
              className="h-auto px-2 text-xs font-semibold text-gray-500 underline-offset-2 hover:text-gray-800 hover:underline"
            >
              {t('listing.filters.reset')}
            </Button>
          )}
          <Button type="submit" size="md" leftIcon={<SearchIcon size={16} />} className="min-w-[10.5rem]">
            {t('listing.filters.showResults')}
            {activeCount > 0 ? ` · ${activeCount}` : ''}
          </Button>
        </div>
      </div>

      {advancedOpen && (
        <div className="mt-3 rounded-xl border border-gray-200/80 bg-white p-3 shadow-sm sm:p-3.5">
          {advancedPanel}
        </div>
      )}

      {chips.length > 0 && (
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
          {chips.map((chip) => (
            <Button
              key={chip.key + chip.label}
              type="button"
              variant="secondary"
              onClick={() => {
                const next = removeFilterGroup(values, chip.key);
                setValues(next);
                apply(next);
              }}
              className="h-auto inline-flex items-center gap-1 rounded-full border border-primary-200 bg-primary-50 px-2.5 py-1 text-xs font-semibold text-primary-900 shadow-none hover:bg-primary-100"
            >
              {chip.label}
              <XIcon size={12} />
            </Button>
          ))}
          <Button
            type="button"
            variant="link"
            onClick={reset}
            className="h-auto px-0 text-xs font-semibold text-gray-500 underline-offset-2 hover:text-gray-800 hover:underline"
          >
            {t('listing.filters.reset')}
          </Button>
        </div>
      )}
    </>
  );

  return (
    <section className="border-b border-gray-200 bg-gradient-to-b from-slate-50 to-white">
      <div className="mx-auto max-w-7xl px-4 py-3 sm:px-6 sm:py-4">
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            apply();
          }}
          className="hidden rounded-2xl border border-gray-200/90 bg-white/90 p-4 shadow-sm backdrop-blur-sm lg:block"
        >
          {filterPanel}
        </form>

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
              <Button
                key={chip.key + chip.label}
                type="button"
                variant="secondary"
                onClick={() => {
                  const next = removeFilterGroup(values, chip.key);
                  setValues(next);
                  apply(next);
                }}
                className="h-auto inline-flex shrink-0 items-center gap-1 rounded-full border border-primary-200 bg-primary-50 px-2.5 py-1 text-xs font-semibold text-primary-900 shadow-none"
              >
                {chip.label}
                <XIcon size={12} />
              </Button>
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
            <Select
              label={t('car.location')}
              options={POPULAR_CITIES.map((c) => ({ value: c, label: c }))}
              value={values.location ?? ''}
              onChange={(e) => set('location', e.target.value)}
              placeholder={t('listing.filters.anyCity')}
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
          </div>

          <div>
            <FieldLabel>{t('car.condition')}</FieldLabel>
            <SegmentedControl
              value={values.condition ?? ''}
              onChange={(v) => set('condition', v)}
              options={conditionOptions}
            />
          </div>
          {PUBLIC_ORDER_LISTINGS_ENABLED && (
            <div>
              <FieldLabel>{t('listing.filters.availability')}</FieldLabel>
              <SegmentedControl
                value={values.availableByOrder ?? ''}
                onChange={setAvailability}
                options={availabilityOptions}
              />
            </div>
          )}
          <div className="flex gap-1.5">
            <FilterToggle active={values.creditAvailable === 'true'} onClick={toggleCredit}>
              {t('listing.filters.credit')}
            </FilterToggle>
            <FilterToggle active={values.barterPossible === 'true'} onClick={toggleBarter}>
              {t('listing.filters.barter')}
            </FilterToggle>
          </div>

          <div className="border-t border-gray-100 pt-4">{advancedPanel}</div>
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
