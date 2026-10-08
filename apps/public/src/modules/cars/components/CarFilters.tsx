'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { VehicleMeta } from '@cars/types';
import { Button, FloatingLabelInput, FloatingLabelSelect, Input, cn } from '@/design-system';
import { TRANSMISSION_LABELS, transmissionTypeKey, FUEL_TYPE_LABELS, fuelTypeKey } from '@cars/shared';
import type { FuelType, Transmission } from '@cars/types';
import { useI18n } from '@/shared/contexts/I18nContext';
import { useCatalogFilterSheet } from '@/shared/contexts/CatalogFilterSheetContext';
import { localizeHref } from '@/shared/i18n/localizeHref';
import { Modal } from '@cars/ui/overlays';
import { ColorSelect } from '@cars/ui/color-picker';
import { ChevronDownIcon } from '@cars/ui/icons';
import { vehicleCatalogApi } from '@/modules/dashboard/services/vehicleCatalogApi';
import { PUBLIC_SHOWROOM_PROGRAM_ENABLED } from '@cars/shared/product';
import {
  FilterChipToggle,
  FilterPillGroup,
  PrimaryFilterFields,
  SegmentedControl,
  ConnectedRange,
} from './PrimaryFilterFields';
import { ActiveFilterChips } from './ActiveFilterChips';
import { ListingSearchInput } from './ListingSearchInput';
import {
  DOOR_OPTIONS,
  POPULAR_MAKES_FALLBACK,
  SELLER_TYPE_OPTIONS,
  BODY_TYPE_OPTIONS,
  countActiveFilters,
  countAdvancedFilters,
  colorOptionsWithSelected,
  ensureSelectedOption,
  extrasOptionsWithSelected,
  normalizeFilterParams,
  paramsKeyFrom,
  parseExtrasParam,
  resolveFilterHref,
  isExtraSelected,
  toggleExtraOption,
  toggleFlagValue,
  type CarFilterValues,
} from './carFilterUtils';

interface CarFiltersProps {
  initialParams: Record<string, string | string[] | undefined>;
  basePath?: '/' | '/elanlar';
  /** Hides the "Marka: Mercedes ×  Filtrləri təmizlə" row.
   * `true` — hidden everywhere: an SEO hub page already says the same
   * thing via its own h1 and breadcrumb (e.g. "Avtomobillər > Mercedes").
   * `'mobile'` — hidden only below `lg`: the main catalog page's mobile
   * "Filtr (N)" trigger already shows the same count, so the row was just
   * repeating it there; desktop keeps it — its own count sits inside the
   * Axtar button rather than next to a persistent icon, and its fields
   * are edited inline anyway, so this stays the more natural fit there. */
  hideActiveChips?: boolean | 'mobile';
}

function SectionTitle({ children, sheet = false }: { children: React.ReactNode; sheet?: boolean }) {
  return (
    <h3
      className={cn(
        'mb-1.5 font-semibold uppercase tracking-[0.06em] text-gray-500',
        sheet ? 'text-[11px]' : 'text-[10px]',
      )}
    >
      {children}
    </h3>
  );
}

/** Tight joined min/max — keeps advanced panel short */
function CompactRange({
  groupLabel,
  fromPlaceholder,
  toPlaceholder,
  fromValue,
  toValue,
  onFromChange,
  onToChange,
  className,
}: {
  groupLabel: string;
  fromPlaceholder: string;
  toPlaceholder: string;
  fromValue: string;
  toValue: string;
  onFromChange: (v: string) => void;
  onToChange: (v: string) => void;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex min-w-0 overflow-hidden rounded-lg border border-gray-200 bg-white',
        className,
      )}
      role="group"
      aria-label={groupLabel}
    >
      <span className="flex shrink-0 items-center whitespace-nowrap border-r border-gray-200 bg-gray-50 px-1.5 text-[11px] font-medium text-gray-600">
        {groupLabel}
      </span>
      <Input
        type="number"
        placeholder={fromPlaceholder}
        value={fromValue}
        onChange={(e) => onFromChange(e.target.value)}
        className="h-10 min-w-0 rounded-none border-0 px-1.5 text-xs shadow-none focus:ring-0"
        aria-label={fromPlaceholder}
      />
      <span className="flex shrink-0 items-center bg-gray-50 px-0.5 text-[10px] text-gray-400" aria-hidden>
        –
      </span>
      <Input
        type="number"
        placeholder={toPlaceholder}
        value={toValue}
        onChange={(e) => onToChange(e.target.value)}
        className="h-10 min-w-0 rounded-none border-0 px-1.5 text-xs shadow-none focus:ring-0"
        aria-label={toPlaceholder}
      />
    </div>
  );
}

function AdvancedFiltersPanel({
  values,
  set,
  setValues,
  meta,
  popularMakes,
  searchAction,
  sheet = false,
}: {
  values: CarFilterValues;
  set: (key: string, val: string) => void;
  setValues: React.Dispatch<React.SetStateAction<CarFilterValues>>;
  meta: VehicleMeta | null;
  popularMakes: string[];
  searchAction?: React.ReactNode;
  /** Two-up sheet layout — pairs every control so a row never holds a single field. */
  sheet?: boolean;
}) {
  const { t } = useI18n();
  const selectedExtras = parseExtrasParam(values.extras);
  const colorOptions = colorOptionsWithSelected(
    (meta?.colors ?? []).map((c) => ({ id: c.id, hex: c.hex, label: c.name })),
    values.color,
  );
  const drivetrainOptions = ensureSelectedOption(
    (meta?.gears ?? []).map((g) => ({ value: g.name, label: g.name })),
    values.drivetrain,
  );
  const marketOptions = ensureSelectedOption(
    (meta?.markets ?? []).map((m) => ({ value: m.id, label: m.name })),
    values.marketId,
  );
  const seatOptions = ensureSelectedOption(
    (meta?.seats ?? []).map((s) => ({ value: s.name, label: s.name })),
    values.seats,
  );
  const extrasOptions = extrasOptionsWithSelected(meta?.extras ?? [], values.extras);

  const transmissionOptions = (Object.keys(TRANSMISSION_LABELS) as Transmission[]).map((v) => ({
    value: v,
    label: t(transmissionTypeKey(v)),
  }));

  const bodyOptions = BODY_TYPE_OPTIONS.map((o) => ({
    value: o.value,
    label: t(o.labelKey as Parameters<typeof t>[0]),
  }));
  const fuelOptions = (Object.keys(FUEL_TYPE_LABELS) as FuelType[]).map((v) => ({
    value: v,
    label: t(fuelTypeKey(v)),
  }));

  /** Only meaningful when showrooms exist — otherwise Hamısı/Şəxsi is a no-op. */
  const sellerOptions = PUBLIC_SHOWROOM_PROGRAM_ENABLED
    ? SELLER_TYPE_OPTIONS.map((o) => ({
        value: o.value,
        label: t(o.labelKey as Parameters<typeof t>[0]),
      }))
    : [];

  const setFlag = (key: string, whenOn: 'true' | 'false') => {
    setValues((prev) => {
      const next = { ...prev };
      const toggled = toggleFlagValue(prev[key], whenOn);
      if (toggled) next[key] = toggled;
      else delete next[key];
      return next;
    });
  };

  const idField = (
    <FloatingLabelInput
      type="number"
      aria-label={t('listing.filters.id')}
      label={t('listing.filters.id')}
      value={values.id ?? ''}
      onChange={(e) => set('id', e.target.value)}
    />
  );
  // Few enough options that a select is slower than just showing every
  // choice as a tappable pill (same reasoning as doors/seats below).
  const transmissionField = sheet ? (
    <div className="col-span-2 min-w-0">
      <span className="mb-1 block text-xs font-medium text-gray-600">{t('car.transmission')}</span>
      <FilterPillGroup
        ariaLabel={t('car.transmission')}
        options={transmissionOptions}
        value={values.transmission ?? ''}
        onChange={(v) => set('transmission', values.transmission === v ? '' : v)}
        size="md"
      />
    </div>
  ) : (
    <FloatingLabelSelect
      aria-label={t('car.transmission')}
      label={t('car.transmission')}
      options={transmissionOptions}
      value={values.transmission ?? ''}
      onChange={(e) => set('transmission', e.target.value)}
    />
  );
  const drivetrainField = sheet ? (
    <div className="col-span-2 min-w-0">
      <span className="mb-1 block text-xs font-medium text-gray-600">{t('car.drivetrain')}</span>
      <FilterPillGroup
        ariaLabel={t('car.drivetrain')}
        options={drivetrainOptions}
        value={values.drivetrain ?? ''}
        onChange={(v) => set('drivetrain', values.drivetrain === v ? '' : v)}
        size="md"
      />
    </div>
  ) : (
    <FloatingLabelSelect
      aria-label={t('car.drivetrain')}
      label={t('car.drivetrain')}
      options={drivetrainOptions}
      value={values.drivetrain ?? ''}
      onChange={(e) => set('drivetrain', e.target.value)}
    />
  );
  // Full width on mobile — ColorSelect's swatch grid panel sizes to its
  // own content (6 columns) and opens flush with its trigger's left edge;
  // squeezed into the right half of a 2-column grid, the panel ran off
  // the right edge of the screen. A full-width trigger keeps the panel
  // inside the viewport without touching ColorSelect itself.
  const colorField = (
    <div className={sheet ? 'col-span-2 min-w-0' : undefined}>
      <ColorSelect
        floatingLabel
        aria-label={t('car.color')}
        options={colorOptions}
        value={values.color ?? ''}
        onChange={(color) => set('color', color)}
        placeholder={t('car.color')}
        clearLabel={t('common.all')}
      />
    </div>
  );
  // Mobile only — large classifieds don't hide these two behind a dropdown either:
  // a handful of numbers reads and taps faster as pills than opening a
  // select just to pick one of 4-5 values. Desktop keeps the select (denser
  // grid, less room per field). Tapping the already-active pill clears it,
  // same toggle convention as the condition/history chips in this panel.
  const doorsField = sheet ? (
    // Full width of its own — a handful of fields sharing a 2-column grid
    // is fine for a single select, but a whole pill row squeezed into
    // half the screen forced the seat pills onto two cramped lines right
    // next to an unrelated field. Its own row, natural pill width; the
    // sheet already scrolls vertically, so the extra height costs nothing.
    <div className="col-span-2 min-w-0">
      <span className="mb-1 block text-xs font-medium text-gray-600">{t('car.doors')}</span>
      <FilterPillGroup
        ariaLabel={t('car.doors')}
        options={DOOR_OPTIONS.map((d) => ({ value: d, label: d }))}
        value={values.doors ?? ''}
        onChange={(v) => set('doors', values.doors === v ? '' : v)}
        size="md"
        pillClassName="min-w-[52px] justify-center"
      />
    </div>
  ) : (
    <FloatingLabelSelect
      aria-label={t('car.doors')}
      label={t('car.doors')}
      options={DOOR_OPTIONS.map((d) => ({ value: d, label: d }))}
      value={values.doors ?? ''}
      onChange={(e) => set('doors', e.target.value)}
    />
  );
  const seatsField = sheet ? (
    <div className="col-span-2 min-w-0">
      <span className="mb-1 block text-xs font-medium text-gray-600">{t('car.seats')}</span>
      <FilterPillGroup
        ariaLabel={t('car.seats')}
        options={seatOptions}
        value={values.seats ?? ''}
        onChange={(v) => set('seats', values.seats === v ? '' : v)}
        size="md"
        pillClassName="min-w-[52px] justify-center"
      />
    </div>
  ) : (
    <FloatingLabelSelect
      aria-label={t('car.seats')}
      label={t('car.seats')}
      options={seatOptions}
      value={values.seats ?? ''}
      onChange={(e) => set('seats', e.target.value)}
    />
  );
  // Full width on mobile — "Hansı bazar üçün" is long enough to clip mid
  // word ("Hansı bazar üç…") squeezed into half a 2-column row; stays a
  // select either way (too many markets to read comfortably as pills).
  const marketField = (
    <div className={sheet ? 'col-span-2' : undefined}>
      <FloatingLabelSelect
        aria-label={t('listing.filters.market')}
        label={t('listing.filters.market')}
        options={marketOptions}
        value={values.marketId ?? ''}
        onChange={(e) => set('marketId', e.target.value)}
      />
    </div>
  );
  const mileageField = (
    <CompactRange
      className="col-span-2"
      groupLabel={t('listing.filters.rangeMileage')}
      fromPlaceholder={t('listing.filters.mileageFrom')}
      toPlaceholder={t('listing.filters.mileageTo')}
      fromValue={values.mileageMin ?? ''}
      toValue={values.mileageMax ?? ''}
      onFromChange={(v) => set('mileageMin', v)}
      onToChange={(v) => set('mileageMax', v)}
    />
  );
  const engineField = (
    <CompactRange
      className="col-span-2"
      groupLabel={t('listing.filters.rangeEngine')}
      fromPlaceholder={t('listing.filters.engineFrom')}
      toPlaceholder={t('listing.filters.engineTo')}
      fromValue={values.engineSizeMin ?? ''}
      toValue={values.engineSizeMax ?? ''}
      onFromChange={(v) => set('engineSizeMin', v)}
      onToChange={(v) => set('engineSizeMax', v)}
    />
  );
  const powerField = (
    <CompactRange
      className="col-span-2"
      groupLabel={t('listing.filters.rangePower')}
      fromPlaceholder={t('listing.filters.powerFrom')}
      toPlaceholder={t('listing.filters.powerTo')}
      fromValue={values.horsepowerMin ?? ''}
      toValue={values.horsepowerMax ?? ''}
      onFromChange={(v) => set('horsepowerMin', v)}
      onToChange={(v) => set('horsepowerMax', v)}
    />
  );
  const sellerField =
    sellerOptions.length > 0 ? (
      <SegmentedControl
        size="sm"
        value={values.sellerType ?? ''}
        onChange={(v) => set('sellerType', v)}
        options={sellerOptions}
      />
    ) : null;

  const chipClass = sheet ? 'w-full justify-center' : undefined;

  const yearField = (
    <div className="col-span-2">
      <ConnectedRange
        groupLabel={t('listing.filters.year')}
        fromPlaceholder={t('listing.filters.yearFrom')}
        toPlaceholder={t('listing.filters.yearTo')}
        fromValue={values.yearMin ?? ''}
        toValue={values.yearMax ?? ''}
        onFromChange={(v) => set('yearMin', v)}
        onToChange={(v) => set('yearMax', v)}
        variant="year"
      />
    </div>
  );
  const bodyField = (
    <FloatingLabelSelect
      aria-label={t('car.body')}
      label={t('car.body')}
      options={bodyOptions}
      value={values.bodyType ?? ''}
      onChange={(e) => set('bodyType', e.target.value)}
    />
  );
  const fuelField = (
    <FloatingLabelSelect
      aria-label={t('car.fuel')}
      label={t('car.fuel')}
      options={fuelOptions}
      value={values.fuelType ?? ''}
      onChange={(e) => set('fuelType', e.target.value)}
    />
  );

  return (
    <div className="divide-y divide-gray-100">
      {/* Mobile sheet: year and fuel type already sit in the always-visible
          primary group above (see PrimaryFilterFields) — repeating them
          here too just showed the same two fields on screen twice at
          once. Desktop's dense bar is further up the page with real
          visual distance from this panel, so it keeps all three. */}
      <section className={sheet ? 'pb-3' : 'pb-2.5'}>
        <SectionTitle sheet={sheet}>{t('listing.filters.sectionSpecs')}</SectionTitle>
        {sheet ? (
          <div className="grid grid-cols-1 gap-1.5">{bodyField}</div>
        ) : (
          <div className="grid grid-cols-2 gap-1.5 lg:grid-cols-4 [&>*]:min-w-0">
            {yearField}
            {bodyField}
            {fuelField}
          </div>
        )}
      </section>

      <section className={sheet ? 'py-3' : 'py-2.5'}>
        <SectionTitle sheet={sheet}>{t('listing.filters.sectionHistory')}</SectionTitle>
        <div className={sheet ? 'grid grid-cols-2 gap-1.5' : 'flex flex-wrap gap-1'}>
          <FilterChipToggle
            className={chipClass}
            spread={sheet}
            active={values.hasHit === 'false'}
            onClick={() => setFlag('hasHit', 'false')}
          >
            {t('listing.filters.noHit')}
          </FilterChipToggle>
          <FilterChipToggle
            className={chipClass}
            spread={sheet}
            active={values.painted === 'false'}
            onClick={() => setFlag('painted', 'false')}
          >
            {t('listing.filters.noPainted')}
          </FilterChipToggle>
          <FilterChipToggle
            className={chipClass}
            spread={sheet}
            active={values.forParts === 'false'}
            onClick={() => setFlag('forParts', 'false')}
          >
            {t('listing.filters.noForParts')}
          </FilterChipToggle>
          <FilterChipToggle
            className={chipClass}
            spread={sheet}
            active={values.vinVerified === 'true'}
            onClick={() => setFlag('vinVerified', 'true')}
          >
            {t('listing.filters.vinVerified')}
          </FilterChipToggle>
        </div>
      </section>

      <section className={sheet ? 'py-3' : 'py-2.5'}>
        <SectionTitle sheet={sheet}>{t('listing.filters.sectionTech')}</SectionTitle>
        {sheet ? (
          <div className="grid grid-cols-2 gap-1.5 [&>*]:min-w-0">
            {idField}
            {transmissionField}
            {drivetrainField}
            {colorField}
            {marketField}
            {doorsField}
            {seatsField}
            {mileageField}
            {engineField}
            {powerField}
            {sellerField}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-5">
            {idField}
            {transmissionField}
            {drivetrainField}
            {colorField}
            {doorsField}
            {seatsField}
            {marketField}
            {mileageField}
            {engineField}
            {powerField}
            {sellerField}
          </div>
        )}
      </section>

      {extrasOptions.length > 0 && (
        <section className={sheet ? 'py-3' : 'py-2.5'}>
          <SectionTitle sheet={sheet}>{t('listing.filters.sectionExtras')}</SectionTitle>
          <div className={sheet ? 'grid grid-cols-2 gap-1.5' : 'flex flex-wrap gap-1'}>
            {extrasOptions.map((opt) => {
              const active = isExtraSelected(selectedExtras, opt);
              return (
                <Button
                  key={opt.id}
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() =>
                    setValues((prev) => {
                      const next = { ...prev };
                      const extras = toggleExtraOption(prev.extras, opt);
                      if (extras) next.extras = extras;
                      else delete next.extras;
                      return next;
                    })
                  }
                  className={cn(
                    'h-10 rounded-lg px-3 text-xs font-semibold shadow-none',
                    sheet && 'w-full justify-center',
                    active
                      ? 'border-primary-500 bg-primary-50 text-primary-800 hover:bg-primary-50'
                      : 'border-gray-200 hover:border-primary-200 hover:bg-primary-50/40',
                  )}
                >
                  {opt.name}
                </Button>
              );
            })}
          </div>
        </section>
      )}

      {/* Desktop only — mobile's make field is already the icon-grid
          picker at the top of the sheet; this plain-chip quick-pick row
          duplicated it in a completely different visual language once
          that picker shipped. */}
      {!sheet && (
        <section className="pt-2.5">
          <SectionTitle>{t('listing.filters.popularMakes')}</SectionTitle>
          <div className="flex items-center gap-2">
            <div className="flex min-w-0 flex-1 gap-1 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {popularMakes.map((make) => (
                <Button
                  key={make}
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    // Just stages the make like every other field — the
                    // debounced live-URL-sync effect below picks it up and
                    // navigates on its own; this handler doesn't need to.
                    const next: CarFilterValues = { ...values, make };
                    if (values.make !== make) delete next.model;
                    setValues(next);
                  }}
                  className={cn(
                    'h-10 shrink-0 rounded-lg px-3 text-xs font-semibold shadow-none',
                    values.make === make
                      ? 'border-primary-500 bg-primary-50 text-primary-800 hover:bg-primary-50'
                      : 'border-gray-200 hover:border-primary-200 hover:bg-primary-50/40',
                  )}
                >
                  {make}
                </Button>
              ))}
            </div>
            {searchAction ? <div className="shrink-0">{searchAction}</div> : null}
          </div>
        </section>
      )}
    </div>
  );
}

export function CarFilters({ initialParams, basePath = '/', hideActiveChips = false }: CarFiltersProps) {
  const router = useRouter();
  const { t, locale } = useI18n();
  const normalizedInitial = useMemo(() => normalizeFilterParams(initialParams), [initialParams]);
  const [values, setValues] = useState<CarFilterValues>(normalizedInitial);
  const [makeId, setMakeId] = useState('');
  const [advancedOpen, setAdvancedOpen] = useState(false);
  // Lives in context, not local state — CarsListingInfinite's results row (a sibling
  // component, not a descendant) renders the actual open/close trigger.
  const { open: mobileOpen, setOpen: setMobileOpen, setActiveCount } = useCatalogFilterSheet();
  const [mobileAdvancedOpen, setMobileAdvancedOpen] = useState(false);
  const [popularMakes, setPopularMakes] = useState<string[]>([...POPULAR_MAKES_FALLBACK]);
  const [meta, setMeta] = useState<VehicleMeta | null>(null);

  const paramsKey = useMemo(() => paramsKeyFrom(normalizedInitial), [normalizedInitial]);
  const initialParamsRef = useRef(normalizedInitial);
  initialParamsRef.current = normalizedInitial;

  // Keep the advanced panel open across URL changes — only the user closes it.
  useEffect(() => {
    setValues({ ...initialParamsRef.current });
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

  const autoSyncTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const apply = useCallback(
    (next?: CarFilterValues) => {
      clearTimeout(autoSyncTimer.current);
      navigate(next ?? values);
      setMobileOpen(false);
    },
    [navigate, values, setMobileOpen],
  );

  // Live URL sync — every pick (make/model, a dropdown, a quick chip)
  // reaches the URL on its own, not only once Axtar is tapped. Debounced
  // so a fast sequence of picks (make, then model, then year) collapses
  // into one navigation instead of one per tap, and so a typed range
  // (price/year/mileage digits) doesn't push a new URL on every keystroke.
  // Guarded against re-firing on the values reset that this same
  // navigation's own response triggers below (paramsKey effect) — without
  // it, every navigation would loop back into another identical one.
  const valuesKey = paramsKeyFrom(values);
  useEffect(() => {
    if (valuesKey === paramsKey) return;
    autoSyncTimer.current = setTimeout(() => navigate(values), 450);
    return () => clearTimeout(autoSyncTimer.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- keyed on valuesKey (content), not the values object itself
  }, [valuesKey, paramsKey, navigate]);

  const reset = useCallback(() => {
    setValues({});
    setMakeId('');
    router.push(localizeHref(locale, basePath));
  }, [basePath, locale, router]);

  const activeCount = countActiveFilters(values);
  const advancedActiveCount = countAdvancedFilters(values);

  useEffect(() => {
    setActiveCount(activeCount);
  }, [activeCount, setActiveCount]);

  // Advanced section always reopens collapsed — mirrors the old trigger's onClick, now
  // that opening the sheet happens from CarsListingInfinite's results row instead.
  useEffect(() => {
    if (mobileOpen) setMobileAdvancedOpen(false);
  }, [mobileOpen]);

  const conditionOptions = [
    { value: '', label: t('listing.filters.conditionAll') },
    { value: 'NEW', label: t('listing.filters.conditionNew') },
    { value: 'USED', label: t('listing.filters.conditionUsed') },
  ];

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

  const advancedPanelProps = {
    values,
    set,
    setValues,
    meta,
    popularMakes,
  } as const;

  return (
    <section className="border-b border-gray-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 pb-2.5 pt-1 sm:px-6 sm:pb-3 sm:pt-1.5">
        {/* Desktop — Avtoline search composition */}
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            apply();
          }}
          className="hidden lg:block"
        >
          <PrimaryFilterFields
            dense
            values={values}
            makeId={makeId}
            set={set}
            setValues={setValues}
            conditionOptions={conditionOptions}
            onToggleCredit={toggleCredit}
            onToggleBarter={toggleBarter}
            trailing={
              advancedOpen ? undefined : (
                <Button
                  type="submit"
                  variant="secondary"
                  size="md"
                  className="h-10 w-full border-primary-200 text-primary-700 hover:bg-primary-50"
                >
                  {t('listing.filters.showResults')}
                  {activeCount > 0 ? ` · ${activeCount}` : ''}
                </Button>
              )
            }
          />

          <div className="mt-1.5 flex flex-wrap items-center justify-between gap-3">
            {/* Back here from the header trial (istifadəçi: "search əvvəlki yerinə qaytar,
                filterin alt hissəsi") — docked in the row that already has the room. */}
            <div className="min-w-0 flex-1 lg:max-w-sm">
              <ListingSearchInput />
            </div>

            <div className="flex shrink-0 items-center gap-3">
              {!advancedOpen && (
                <Button
                  type="button"
                  variant="link"
                  size="sm"
                  onClick={() => setAdvancedOpen(true)}
                  rightIcon={<ChevronDownIcon size={14} />}
                  className="h-auto px-0 text-sm font-semibold text-primary-700 no-underline shadow-none hover:text-primary-900"
                >
                  {t('listing.filters.more')}
                  {advancedActiveCount > 0 ? ` · ${advancedActiveCount}` : ''}
                </Button>
              )}

              {/* Conditionally rendered (not an always-present `invisible` placeholder) so
                  "Ətraflı axtarış" sits flush against the right edge when no filter is active
                  (istifadəçi: "ətraflı axtarış tam sağ containerə sıxılmayıb"). */}
              {activeCount > 0 && (
                <Button
                  type="button"
                  variant="link"
                  onClick={reset}
                  className="h-auto px-0 text-xs font-semibold text-gray-500 underline-offset-2 hover:text-gray-800 hover:underline"
                >
                  {t('listing.filters.reset')}
                </Button>
              )}
            </div>
          </div>

          {advancedOpen && (
            <div className="mt-2 rounded-xl border border-gray-200 bg-gray-50/50 p-2.5">
              <AdvancedFiltersPanel
                {...advancedPanelProps}
                searchAction={
                  <div className="flex shrink-0 items-center gap-3">
                    <Button
                      type="button"
                      variant="link"
                      size="sm"
                      onClick={() => setAdvancedOpen(false)}
                      rightIcon={<ChevronDownIcon size={14} className="rotate-180" />}
                      className="h-auto px-0 text-sm font-semibold text-primary-700 no-underline shadow-none hover:text-primary-900"
                    >
                      {t('listing.filters.showCompact')}
                    </Button>
                    <Button
                      type="submit"
                      variant="secondary"
                      size="md"
                      className="h-10 min-w-[9.5rem] border-primary-200 text-primary-700 hover:bg-primary-50"
                      onClick={() => setAdvancedOpen(false)}
                    >
                      {t('listing.filters.showResults')}
                      {activeCount > 0 ? ` · ${activeCount}` : ''}
                    </Button>
                  </div>
                }
              />
            </div>
          )}
        </form>

      </div>

      <Modal
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        title={t('listing.filters.mobileTitle')}
        className="max-h-[92dvh] max-w-lg"
        bodyClassName="px-4 py-4"
        footerClassName="px-4 py-3"
        headerAction={
          // De-emphasized on purpose — a plain text link, not a button sharing
          // the footer's visual weight with "Elanı göstər" (the one real action here).
          <Button
            type="button"
            variant="link"
            size="sm"
            onClick={reset}
            className="h-auto px-0 text-sm font-semibold text-gray-500 no-underline shadow-none hover:text-gray-800"
          >
            {t('listing.filters.reset')}
          </Button>
        }
        footer={
          <Button
            type="button"
            className="w-full"
            onClick={() => apply()}
          >
            {t('listing.filters.showResults')}
          </Button>
        }
      >
        <div className="space-y-3">
          <PrimaryFilterFields
            values={values}
            makeId={makeId}
            set={set}
            setValues={setValues}
            onToggleCredit={toggleCredit}
            onToggleBarter={toggleBarter}
          />
          {!mobileAdvancedOpen ? (
            <Button
              type="button"
              variant="link"
              size="sm"
              onClick={() => setMobileAdvancedOpen(true)}
              rightIcon={<ChevronDownIcon size={14} />}
              className="h-auto px-0 text-sm font-semibold text-primary-700 no-underline shadow-none hover:text-primary-900"
            >
              {t('listing.filters.more')}
              {advancedActiveCount > 0 ? ` · ${advancedActiveCount}` : ''}
            </Button>
          ) : (
            <div className="space-y-3 border-t border-gray-100 pt-3">
              <Button
                type="button"
                variant="link"
                size="sm"
                onClick={() => setMobileAdvancedOpen(false)}
                rightIcon={<ChevronDownIcon size={14} className="rotate-180" />}
                className="h-auto px-0 text-sm font-semibold text-primary-700 no-underline shadow-none hover:text-primary-900"
              >
                {t('listing.filters.showCompact')}
              </Button>
              <AdvancedFiltersPanel {...advancedPanelProps} sheet />
            </div>
          )}
        </div>
      </Modal>

      {hideActiveChips !== true && (
        <div className={cn('mx-auto max-w-7xl', hideActiveChips === 'mobile' && 'hidden lg:block')}>
          <ActiveFilterChips
            values={values}
            onRemove={(next) => navigate(next)}
            onClearAll={reset}
          />
        </div>
      )}
    </section>
  );
}
