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
const conditionOptions = Object.entries(CONDITION_LABELS).map(([v, l]) => ({ value: v, label: l }));

/** Collapse to mini bar after scrolling past this */
const SCROLL_COLLAPSE_Y = 280;
/** Near top of page — always show short filter */
const SCROLL_TOP_Y = 72;
const SCROLL_LOCK_MS = 450;

interface CarFiltersProps {
  initialParams: Record<string, string>;
  basePath?: '/' | '/cars';
}

function OptionPills({
  options,
  value,
  onChange,
}: {
  options: { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((opt) => {
        const active = value === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(active ? '' : opt.value)}
            className={cn(
              'rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition',
              active
                ? 'border-primary-600 bg-primary-600 text-white'
                : 'border-gray-300 bg-white text-gray-700 hover:border-gray-400 hover:bg-gray-50',
            )}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

export function CarFilters({ initialParams, basePath = '/' }: CarFiltersProps) {
  const router = useRouter();
  const { t } = useI18n();
  const [values, setValues] = useState<CarFilterValues>({ ...initialParams });
  const [makeId, setMakeId] = useState('');
  /** True after user scrolled down — short filter returns via hover, stays until search/scroll */
  const [scrolledAway, setScrolledAway] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [popularMakes, setPopularMakes] = useState<string[]>([...POPULAR_MAKES_FALLBACK]);

  const paramsKey = useMemo(() => paramsKeyFrom(initialParams), [initialParams]);
  const scrolledAwayRef = useRef(false);
  const expandedRef = useRef(false);
  const advancedRef = useRef(false);
  const lockUntilRef = useRef(0);
  const initialParamsRef = useRef(initialParams);
  initialParamsRef.current = initialParams;

  const showCompact = !scrolledAway || expanded;

  const lockScrollHandling = useCallback((ms = SCROLL_LOCK_MS) => {
    lockUntilRef.current = performance.now() + ms;
  }, []);

  const openCompact = useCallback(() => {
    if (expandedRef.current) return;
    expandedRef.current = true;
    setExpanded(true);
    lockScrollHandling();
  }, [lockScrollHandling]);

  const collapseCompact = useCallback(() => {
    expandedRef.current = false;
    setExpanded(false);
    advancedRef.current = false;
    setAdvancedOpen(false);
    lockScrollHandling();
  }, [lockScrollHandling]);

  const toggleAdvanced = useCallback(() => {
    lockScrollHandling(600);
    setAdvancedOpen((prev) => {
      const next = !prev;
      advancedRef.current = next;
      return next;
    });
  }, [lockScrollHandling]);

  useEffect(() => {
    setValues({ ...initialParamsRef.current });
    advancedRef.current = false;
    setAdvancedOpen(false);
  }, [paramsKey]);

  useEffect(() => {
    let lastY = typeof window !== 'undefined' ? window.scrollY : 0;

    const onScroll = () => {
      if (performance.now() < lockUntilRef.current) {
        lastY = window.scrollY;
        return;
      }

      const y = window.scrollY;
      const goingDown = y > lastY + 8;
      lastY = y;

      if (y <= SCROLL_TOP_Y) {
        scrolledAwayRef.current = false;
        setScrolledAway(false);
        expandedRef.current = false;
        setExpanded(false);
        return;
      }

      if (y >= SCROLL_COLLAPSE_Y) {
        scrolledAwayRef.current = true;
        setScrolledAway(true);
      }

      // Hide short filter on downward scroll (also covers search-open → scroll away)
      if (goingDown && expandedRef.current) {
        collapseCompact();
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [collapseCompact]);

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
      // Search collapses the short filter when user is scrolled down
      if (scrolledAwayRef.current) collapseCompact();
    },
    [collapseCompact, navigate, values],
  );

  const reset = useCallback(() => {
    setValues({});
    setMakeId('');
    advancedRef.current = false;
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
    fuelLabels: FUEL_TYPE_LABELS,
    transmissionLabels: TRANSMISSION_LABELS,
    conditionLabels: CONDITION_LABELS,
    bodyLabels,
  });

  const advancedActiveCount = countActiveFilters({
    mileageMax: values.mileageMax ?? '',
    fuelType: values.fuelType ?? '',
    transmission: values.transmission ?? '',
    condition: values.condition ?? '',
    bodyType: values.bodyType ?? '',
  });

  const sortValue = values.sort || 'createdAt,desc';

  return (
    <section
      className="sticky top-16 z-40 border-b border-gray-300 bg-white shadow-md"
      onMouseEnter={() => {
        if (scrolledAwayRef.current) openCompact();
      }}
    >      <div className="mx-auto max-w-7xl px-4 py-2 sm:px-6">
        {/* Desktop — both modes stay mounted; CSS avoids remount thrash */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            apply();
          }}
          className="hidden lg:block"
        >
          {/* Mini bar */}
          <div
            className={cn(
              'grid transition-[grid-template-rows,opacity] duration-300 ease-out',
              showCompact ? 'grid-rows-[0fr] opacity-0' : 'grid-rows-[1fr] opacity-100',
            )}
            aria-hidden={showCompact}
          >
            <div className="overflow-hidden">
              <div className={cn('flex items-center gap-3', showCompact && 'pointer-events-none')}>
                <Button
                  type="button"
                  variant="secondary"
                  size="md"
                  leftIcon={<FilterIcon size={16} />}
                  onClick={openCompact}
                >
                  {t('listing.filters.showBar')}
                  {activeCount > 0 ? ` · ${activeCount}` : ''}
                </Button>
                {chips.length > 0 && (
                  <div className="flex min-w-0 flex-1 items-center gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    {chips.slice(0, 4).map((chip) => (
                      <span
                        key={chip.key + chip.label}
                        className="shrink-0 rounded-full border border-gray-300 bg-gray-50 px-2.5 py-1 text-xs font-medium text-gray-700"
                      >
                        {chip.label}
                      </span>
                    ))}
                    {chips.length > 4 && (
                      <span className="shrink-0 text-xs font-semibold text-gray-500">+{chips.length - 4}</span>
                    )}
                  </div>
                )}
                <Button type="submit" size="md" leftIcon={<SearchIcon size={16} />} className="ml-auto shrink-0">
                  {t('action.search')}
                </Button>
              </div>
            </div>
          </div>

          {/* Short + advanced filter */}
          <div
            className={cn(
              'grid transition-[grid-template-rows,opacity] duration-300 ease-out',
              showCompact ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
            )}
            aria-hidden={!showCompact}
          >
            <div className="overflow-hidden">
              <div
                className={cn(
                  'rounded-xl border border-gray-300 bg-white px-3 py-2.5',
                  !showCompact && 'pointer-events-none',
                )}
              >
                <div className="grid items-end gap-2 lg:grid-cols-[1.1fr_1.1fr_0.9fr_0.9fr_0.9fr_auto]">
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
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-gray-700">{t('car.price')}</label>
                    <div className="grid grid-cols-2 gap-1.5">
                      <Input
                        type="number"
                        placeholder={t('listing.filters.priceFrom')}
                        value={values.priceMin ?? ''}
                        onChange={(e) => set('priceMin', e.target.value)}
                        className="h-10"
                      />
                      <Input
                        type="number"
                        placeholder={t('listing.filters.priceTo')}
                        value={values.priceMax ?? ''}
                        onChange={(e) => set('priceMax', e.target.value)}
                        className="h-10"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-gray-700">{t('car.year')}</label>
                    <div className="grid grid-cols-2 gap-1.5">
                      <Input
                        type="number"
                        placeholder={t('listing.filters.yearFrom')}
                        value={values.yearMin ?? ''}
                        onChange={(e) => set('yearMin', e.target.value)}
                        className="h-10"
                      />
                      <Input
                        type="number"
                        placeholder={t('listing.filters.yearTo')}
                        value={values.yearMax ?? ''}
                        onChange={(e) => set('yearMax', e.target.value)}
                        className="h-10"
                      />
                    </div>
                  </div>
                  <Select
                    label={t('car.location')}
                    options={POPULAR_CITIES.map((c) => ({ value: c, label: c }))}
                    value={values.location ?? ''}
                    onChange={(e) => set('location', e.target.value)}
                    placeholder={t('listing.filters.anyCity')}
                  />
                  <div className="flex gap-2 pb-0.5">
                    <Button
                      type="button"
                      variant={advancedOpen || advancedActiveCount > 0 ? 'secondary' : 'ghost'}
                      size="md"
                      leftIcon={<FilterIcon size={16} />}
                      onClick={toggleAdvanced}
                    >
                      {t('listing.filters.advanced')}
                      {advancedActiveCount > 0 ? ` · ${advancedActiveCount}` : ''}
                      <ChevronDownIcon
                        size={14}
                        className={cn('ml-1 transition-transform duration-300', advancedOpen && 'rotate-180')}
                      />
                    </Button>
                    <Button type="submit" size="md" leftIcon={<SearchIcon size={16} />}>
                      {t('action.search')}
                    </Button>
                  </div>
                </div>

                {/* Advanced — animated, always mounted */}
                <div
                  className={cn(
                    'grid transition-[grid-template-rows,opacity] duration-300 ease-out',
                    advancedOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
                  )}
                >
                  <div className="overflow-hidden">
                    <div className={cn('space-y-4 border-t border-gray-200 pt-3', !advancedOpen && 'pointer-events-none')}>
                      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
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
                        <Select
                          label={t('car.condition')}
                          options={conditionOptions}
                          value={values.condition ?? ''}
                          onChange={(e) => set('condition', e.target.value)}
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
                        <p className="mb-2 text-xs font-semibold text-gray-800">{t('car.body')}</p>
                        <OptionPills
                          value={values.bodyType ?? ''}
                          onChange={(v) => set('bodyType', v)}
                          options={BODY_TYPE_OPTIONS.map((o) => ({
                            value: o.value,
                            label: t(o.labelKey as Parameters<typeof t>[0]),
                          }))}
                        />
                      </div>

                      <div className="flex items-center gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                        <span className="shrink-0 text-xs font-semibold text-gray-700">
                          {t('listing.filters.popularMakes')}:
                        </span>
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
                              'shrink-0 rounded-full border px-3 py-1 text-xs font-semibold transition',
                              values.make === make
                                ? 'border-primary-700 bg-primary-600 text-white'
                                : 'border-gray-300 bg-white text-gray-700 hover:border-gray-400',
                            )}
                          >
                            {make}
                          </button>
                        ))}
                      </div>

                      <div className="flex justify-end gap-2">
                        {activeCount > 0 && (
                          <Button type="button" variant="ghost" size="md" onClick={reset}>
                            {t('listing.filters.clearAll')}
                          </Button>
                        )}
                        <Button type="submit" size="md" leftIcon={<SearchIcon size={16} />}>
                          {t('action.search')}
                          {activeCount > 0 ? ` · ${activeCount}` : ''}
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>

                {chips.length > 0 && (
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    {chips.map((chip) => (
                      <button
                        key={chip.key + chip.label}
                        type="button"
                        onClick={() => {
                          const next = removeFilterGroup(values, chip.key);
                          setValues(next);
                          apply(next);
                        }}
                        className="inline-flex items-center gap-1 rounded-full border border-primary-300 bg-primary-50 px-2.5 py-1 text-xs font-semibold text-primary-900 transition hover:bg-primary-100"
                      >
                        {chip.label}
                        <XIcon size={12} />
                      </button>
                    ))}
                    {activeCount > 0 && (
                      <button
                        type="button"
                        onClick={reset}
                        className="text-xs font-semibold text-gray-600 underline-offset-2 hover:text-gray-900 hover:underline"
                      >
                        {t('listing.filters.clearAll')}
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </form>

        {/* Mobile */}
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
                className="inline-flex shrink-0 items-center gap-1 rounded-full border border-primary-300 bg-primary-50 px-2.5 py-1 text-xs font-semibold text-primary-900"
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
            <Select
              label={t('car.location')}
              options={POPULAR_CITIES.map((c) => ({ value: c, label: c }))}
              value={values.location ?? ''}
              onChange={(e) => set('location', e.target.value)}
              placeholder={t('listing.filters.anyCity')}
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
              label={t('listing.filters.priceFrom')}
              type="number"
              value={values.priceMin ?? ''}
              onChange={(e) => set('priceMin', e.target.value)}
            />
            <Input
              label={t('listing.filters.priceTo')}
              type="number"
              value={values.priceMax ?? ''}
              onChange={(e) => set('priceMax', e.target.value)}
            />
            <Input
              label={t('listing.filters.yearFrom')}
              type="number"
              value={values.yearMin ?? ''}
              onChange={(e) => set('yearMin', e.target.value)}
            />
            <Input
              label={t('listing.filters.yearTo')}
              type="number"
              value={values.yearMax ?? ''}
              onChange={(e) => set('yearMax', e.target.value)}
            />
          </div>
          <div>
            <p className="mb-2 text-xs font-semibold text-gray-800">{t('car.body')}</p>
            <OptionPills
              value={values.bodyType ?? ''}
              onChange={(v) => set('bodyType', v)}
              options={BODY_TYPE_OPTIONS.map((o) => ({
                value: o.value,
                label: t(o.labelKey as Parameters<typeof t>[0]),
              }))}
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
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
            <Input
              label={t('listing.filters.maxMileage')}
              type="number"
              value={values.mileageMax ?? ''}
              onChange={(e) => set('mileageMax', e.target.value)}
            />
          </div>
        </div>
        <div className="sticky bottom-0 mt-6 flex gap-2 border-t border-gray-200 bg-white pt-4">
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
