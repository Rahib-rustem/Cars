'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Button, Input, Select, cn } from '@/design-system';
import { FUEL_TYPE_LABELS, CONDITION_LABELS, TRANSMISSION_LABELS } from '@cars/shared';
import { useI18n } from '@/shared/contexts/I18nContext';
import { Modal } from '@cars/ui/overlays';
import {
  ChevronDownIcon,
  FilterIcon,
  SearchIcon,
  XIcon,
} from '@cars/ui/icons';
import {
  POPULAR_CITIES,
  POPULAR_MAKES,
  PRICE_PRESETS,
  YEAR_PRESETS,
  buildSearchParams,
  countActiveFilters,
  getActiveFilterChips,
  paramsKeyFrom,
  removeFilterGroup,
  type CarFilterValues,
} from './carFilterUtils';

const fuelOptions = Object.entries(FUEL_TYPE_LABELS).map(([v, l]) => ({ value: v, label: l }));
const transmissionOptions = Object.entries(TRANSMISSION_LABELS).map(([v, l]) => ({ value: v, label: l }));
const conditionOptions = Object.entries(CONDITION_LABELS).map(([v, l]) => ({ value: v, label: l }));

type PanelId = 'price' | 'year' | 'specs' | null;

interface CarFiltersProps {
  initialParams: Record<string, string>;
  basePath?: '/' | '/cars';
}

interface FilterDropdownProps {
  label: string;
  active: boolean;
  open: boolean;
  onToggle: () => void;
  onClose: () => void;
  children: ReactNode;
  footer: ReactNode;
  className?: string;
}

function FilterDropdown({
  label,
  active,
  open,
  onToggle,
  onClose,
  children,
  footer,
  className,
}: FilterDropdownProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onDocClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    }
    function onEsc(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onEsc);
    };
  }, [open, onClose]);

  return (
    <div ref={ref} className={cn('relative', className)}>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className={cn(
          'inline-flex h-10 items-center gap-1.5 rounded-lg border px-3 text-sm font-medium transition-all',
          active
            ? 'border-primary-300 bg-primary-50 text-primary-700 shadow-sm'
            : 'border-gray-200 bg-white text-gray-700 hover:border-gray-300 hover:bg-gray-50',
          open && 'border-primary-400 ring-2 ring-primary-100',
        )}
      >
        {label}
        <ChevronDownIcon size={14} className={cn('text-gray-400 transition-transform', open && 'rotate-180')} />
      </button>
      {open && (
        <div className="absolute left-0 top-[calc(100%+0.5rem)] z-50 w-[min(100vw-2rem,20rem)] rounded-xl border border-gray-200 bg-white p-4 shadow-xl ring-1 ring-black/5">
          {children}
          <div className="mt-4 flex items-center gap-2 border-t border-gray-100 pt-3">{footer}</div>
        </div>
      )}
    </div>
  );
}

function PresetPills({
  options,
  onSelect,
  formatLabel,
}: {
  options: readonly number[];
  onSelect: (value: number) => void;
  formatLabel: (value: number) => string;
}) {
  return (
    <div className="mt-3 flex flex-wrap gap-1.5">
      {options.map((value) => (
        <button
          key={value}
          type="button"
          onClick={() => onSelect(value)}
          className="rounded-full border border-gray-200 bg-gray-50 px-2.5 py-1 text-xs font-medium text-gray-600 transition hover:border-primary-300 hover:bg-primary-50 hover:text-primary-700"
        >
          {formatLabel(value)}
        </button>
      ))}
    </div>
  );
}

export function CarFilters({ initialParams, basePath = '/' }: CarFiltersProps) {
  const router = useRouter();
  const { t } = useI18n();
  const [values, setValues] = useState<CarFilterValues>({ ...initialParams });
  const [openPanel, setOpenPanel] = useState<PanelId>(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  const paramsKey = useMemo(() => paramsKeyFrom(initialParams), [initialParams]);

  useEffect(() => {
    setValues({ ...initialParams });
  }, [paramsKey, initialParams]);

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
      setOpenPanel(null);
      setMobileOpen(false);
    },
    [navigate, values],
  );

  const reset = useCallback(() => {
    setValues({});
    setOpenPanel(null);
    setMobileOpen(false);
    router.push(basePath);
  }, [basePath, router]);

  const activeCount = countActiveFilters(values);
  const chips = getActiveFilterChips(values, {
    make: t('car.make'),
    model: t('car.model'),
    year: t('car.year'),
    price: t('car.price'),
    mileage: t('car.mileage'),
    fuel: t('car.fuel'),
    transmission: t('car.transmission'),
    condition: t('car.condition'),
    location: t('car.location'),
    fuelLabels: FUEL_TYPE_LABELS,
    transmissionLabels: TRANSMISSION_LABELS,
    conditionLabels: CONDITION_LABELS,
  });

  const priceActive = Boolean(values.priceMin || values.priceMax);
  const yearActive = Boolean(values.yearMin || values.yearMax);
  const specsActive = Boolean(
    values.mileageMax || values.fuelType || values.transmission || values.condition || values.location,
  );

  const togglePanel = (panel: PanelId) => setOpenPanel((cur) => (cur === panel ? null : panel));

  const filterFields = (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2">
        <Input
          label={t('car.make')}
          placeholder="BMW, Toyota..."
          value={values.make ?? ''}
          onChange={(e) => set('make', e.target.value)}
        />
        <Input
          label={t('car.model')}
          placeholder="Camry, X5..."
          value={values.model ?? ''}
          onChange={(e) => set('model', e.target.value)}
        />
      </div>

      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">{t('car.price')}</p>
        <div className="grid grid-cols-2 gap-2">
          <Input
            type="number"
            placeholder={t('listing.filters.priceFrom')}
            value={values.priceMin ?? ''}
            onChange={(e) => set('priceMin', e.target.value)}
          />
          <Input
            type="number"
            placeholder={t('listing.filters.priceTo')}
            value={values.priceMax ?? ''}
            onChange={(e) => set('priceMax', e.target.value)}
          />
        </div>
        <PresetPills
          options={PRICE_PRESETS}
          formatLabel={(v) => t('listing.filters.upToPrice', { price: String(v.toLocaleString('az-AZ')) })}
          onSelect={(v) => setValues((prev) => ({ ...prev, priceMax: String(v), priceMin: prev.priceMin ?? '' }))}
        />
      </div>

      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">{t('car.year')}</p>
        <div className="grid grid-cols-2 gap-2">
          <Input
            type="number"
            placeholder={t('listing.filters.yearFrom')}
            value={values.yearMin ?? ''}
            onChange={(e) => set('yearMin', e.target.value)}
          />
          <Input
            type="number"
            placeholder={t('listing.filters.yearTo')}
            value={values.yearMax ?? ''}
            onChange={(e) => set('yearMax', e.target.value)}
          />
        </div>
        <PresetPills
          options={YEAR_PRESETS}
          formatLabel={(v) => t('listing.filters.fromYear', { year: String(v) })}
          onSelect={(v) => setValues((prev) => ({ ...prev, yearMin: String(v), yearMax: prev.yearMax ?? '' }))}
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Input
          label={t('listing.filters.maxMileage')}
          type="number"
          placeholder="200000"
          value={values.mileageMax ?? ''}
          onChange={(e) => set('mileageMax', e.target.value)}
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
          label={t('car.condition')}
          options={conditionOptions}
          value={values.condition ?? ''}
          onChange={(e) => set('condition', e.target.value)}
          placeholder={t('common.all')}
        />
      </div>

      <div>
        <Input
          label={t('car.location')}
          placeholder="Bakı, Gəncə..."
          value={values.location ?? ''}
          onChange={(e) => set('location', e.target.value)}
        />
        <div className="mt-2 flex flex-wrap gap-1.5">
          {POPULAR_CITIES.map((city) => (
            <button
              key={city}
              type="button"
              onClick={() => set('location', city)}
              className={cn(
                'rounded-full border px-2.5 py-1 text-xs font-medium transition',
                values.location === city
                  ? 'border-primary-300 bg-primary-50 text-primary-700'
                  : 'border-gray-200 bg-white text-gray-600 hover:border-gray-300',
              )}
            >
              {city}
            </button>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <section className="sticky top-16 z-40 border-b border-gray-200 bg-gray-50/95 backdrop-blur-md">
      <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6">
        {/* Desktop toolbar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            apply();
          }}
          className="hidden lg:block"
        >
          <div className="rounded-2xl border border-gray-200 bg-white p-3 shadow-sm">
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex min-w-[14rem] flex-1 items-center overflow-hidden rounded-xl border border-gray-200 bg-gray-50 focus-within:border-primary-400 focus-within:ring-2 focus-within:ring-primary-100">
                <div className="flex flex-1 items-center gap-2 px-3">
                  <SearchIcon size={18} className="shrink-0 text-gray-400" />
                  <input
                    type="text"
                    placeholder={t('car.make')}
                    value={values.make ?? ''}
                    onChange={(e) => set('make', e.target.value)}
                    className="h-10 min-w-0 flex-1 bg-transparent text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none"
                  />
                </div>
                <div className="hidden h-6 w-px bg-gray-200 sm:block" />
                <input
                  type="text"
                  placeholder={t('car.model')}
                  value={values.model ?? ''}
                  onChange={(e) => set('model', e.target.value)}
                  className="hidden h-10 min-w-[8rem] flex-1 bg-transparent px-3 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none sm:block"
                />
              </div>

              <FilterDropdown
                label={t('car.price')}
                active={priceActive}
                open={openPanel === 'price'}
                onToggle={() => togglePanel('price')}
                onClose={() => setOpenPanel(null)}
                footer={
                  <>
                    <Button type="button" size="sm" onClick={() => apply()} className="flex-1">
                      {t('listing.filters.apply')}
                    </Button>
                    {priceActive && (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          const next = { ...values };
                          delete next.priceMin;
                          delete next.priceMax;
                          setValues(next);
                        }}
                      >
                        {t('action.reset')}
                      </Button>
                    )}
                  </>
                }
              >
                <p className="text-sm font-medium text-gray-900">{t('car.price')} (AZN)</p>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <Input
                    type="number"
                    placeholder={t('listing.filters.priceFrom')}
                    value={values.priceMin ?? ''}
                    onChange={(e) => set('priceMin', e.target.value)}
                  />
                  <Input
                    type="number"
                    placeholder={t('listing.filters.priceTo')}
                    value={values.priceMax ?? ''}
                    onChange={(e) => set('priceMax', e.target.value)}
                  />
                </div>
                <PresetPills
                  options={PRICE_PRESETS}
                  formatLabel={(v) => t('listing.filters.upToPrice', { price: String(v.toLocaleString('az-AZ')) })}
                  onSelect={(v) => setValues((prev) => ({ ...prev, priceMax: String(v) }))}
                />
              </FilterDropdown>

              <FilterDropdown
                label={t('car.year')}
                active={yearActive}
                open={openPanel === 'year'}
                onToggle={() => togglePanel('year')}
                onClose={() => setOpenPanel(null)}
                footer={
                  <>
                    <Button type="button" size="sm" onClick={() => apply()} className="flex-1">
                      {t('listing.filters.apply')}
                    </Button>
                    {yearActive && (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          const next = { ...values };
                          delete next.yearMin;
                          delete next.yearMax;
                          setValues(next);
                        }}
                      >
                        {t('action.reset')}
                      </Button>
                    )}
                  </>
                }
              >
                <p className="text-sm font-medium text-gray-900">{t('car.year')}</p>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <Input
                    type="number"
                    placeholder={t('listing.filters.yearFrom')}
                    value={values.yearMin ?? ''}
                    onChange={(e) => set('yearMin', e.target.value)}
                  />
                  <Input
                    type="number"
                    placeholder={t('listing.filters.yearTo')}
                    value={values.yearMax ?? ''}
                    onChange={(e) => set('yearMax', e.target.value)}
                  />
                </div>
                <PresetPills
                  options={YEAR_PRESETS}
                  formatLabel={(v) => t('listing.filters.fromYear', { year: String(v) })}
                  onSelect={(v) => setValues((prev) => ({ ...prev, yearMin: String(v) }))}
                />
              </FilterDropdown>

              <FilterDropdown
                label={t('listing.filters.more')}
                active={specsActive}
                open={openPanel === 'specs'}
                onToggle={() => togglePanel('specs')}
                onClose={() => setOpenPanel(null)}
                className="hidden xl:block"
                footer={
                  <>
                    <Button type="button" size="sm" onClick={() => apply()} className="flex-1">
                      {t('listing.filters.apply')}
                    </Button>
                    {specsActive && (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          const next = { ...values };
                          delete next.mileageMax;
                          delete next.fuelType;
                          delete next.transmission;
                          delete next.condition;
                          delete next.location;
                          setValues(next);
                        }}
                      >
                        {t('action.reset')}
                      </Button>
                    )}
                  </>
                }
              >
                <div className="grid gap-3">
                  <Input
                    label={t('listing.filters.maxMileage')}
                    type="number"
                    value={values.mileageMax ?? ''}
                    onChange={(e) => set('mileageMax', e.target.value)}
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
                    label={t('car.location')}
                    value={values.location ?? ''}
                    onChange={(e) => set('location', e.target.value)}
                  />
                </div>
              </FilterDropdown>

              <Button type="submit" size="md" leftIcon={<SearchIcon size={16} />}>
                {t('action.search')}
              </Button>
              {activeCount > 0 && (
                <Button type="button" variant="ghost" size="md" onClick={reset}>
                  {t('listing.filters.clearAll')}
                </Button>
              )}
            </div>

            {chips.length > 0 && (
              <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-gray-100 pt-3">
                <span className="text-xs font-medium text-gray-500">{t('listing.filters.active')}:</span>
                {chips.map((chip) => (
                  <button
                    key={chip.key + chip.label}
                    type="button"
                    onClick={() => {
                      const next = removeFilterGroup(values, chip.key);
                      setValues(next);
                      apply(next);
                    }}
                    className="inline-flex items-center gap-1 rounded-full border border-primary-200 bg-primary-50 px-2.5 py-1 text-xs font-medium text-primary-800 transition hover:bg-primary-100"
                  >
                    {chip.label}
                    <XIcon size={12} />
                  </button>
                ))}
              </div>
            )}

            <div className="mt-3 flex items-center gap-2 overflow-x-auto border-t border-gray-100 pt-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <span className="shrink-0 text-xs font-medium text-gray-500">{t('listing.filters.popularMakes')}:</span>
              {POPULAR_MAKES.map((make) => (
                <button
                  key={make}
                  type="button"
                  onClick={() => {
                    const next = { ...values, make };
                    setValues(next);
                    apply(next);
                  }}
                  className={cn(
                    'shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition',
                    values.make === make
                      ? 'border-primary-300 bg-primary-600 text-white'
                      : 'border-gray-200 bg-white text-gray-600 hover:border-gray-300 hover:bg-gray-50',
                  )}
                >
                  {make}
                </button>
              ))}
            </div>
          </div>
        </form>

        {/* Mobile toolbar */}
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
            {t('action.search')}
          </Button>
        </div>

        {chips.length > 0 && (
          <div className="mt-2 flex gap-2 overflow-x-auto lg:hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {chips.map((chip) => (
              <button
                key={chip.key + chip.label}
                type="button"
                onClick={() => {
                  const next = removeFilterGroup(values, chip.key);
                  setValues(next);
                  apply(next);
                }}
                className="inline-flex shrink-0 items-center gap-1 rounded-full border border-primary-200 bg-white px-2.5 py-1 text-xs font-medium text-primary-800"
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
        {filterFields}
        <div className="sticky bottom-0 mt-6 flex gap-2 border-t border-gray-100 bg-white pt-4">
          <Button type="button" variant="secondary" className="flex-1" onClick={reset}>
            {t('listing.filters.clearAll')}
          </Button>
          <Button type="button" className="flex-1" onClick={() => apply()}>
            {t('listing.filters.showResults')}
          </Button>
        </div>
      </Modal>
    </section>
  );
}
