'use client';

import { useMemo, useRef, useState } from 'react';
import { Button, CitySelect, FloatingLabelInput, FloatingLabelSelect, cn } from '@/design-system';
import { FUEL_TYPE_LABELS, fuelTypeKey } from '@cars/shared';
import type { FuelType } from '@cars/types';
import { useDismissOnOutside } from '@cars/ui/hooks/useDismissOnOutside';
import { ChevronDownIcon } from '@cars/ui/icons';
import { useI18n } from '@/shared/contexts/I18nContext';
import { useLoadCities } from '@/shared/hooks/useLoadCities';
import { FilterOptionGrid } from './FilterOptionGrid';
import { FilterSuggestInput } from './FilterSuggestInput';
import { QuickFilterChips } from './QuickFilterChips';
import { BODY_TYPE_OPTIONS, type CarFilterValues } from './carFilterUtils';

const YEAR_LIST_FLOOR = 1970;

function yearOptions(): number[] {
  const ceiling = new Date().getFullYear() + 1;
  const years: number[] = [];
  for (let y = ceiling; y >= YEAR_LIST_FLOOR; y--) years.push(y);
  return years;
}
const YEAR_OPTIONS = yearOptions();

/** One side of a year range: typeable like any number field, but also opens a scrollable
 * dropdown of real years (narrowed live by whatever's typed) — same "type or pick" contract
 * as `FilterSuggestInput`, just backed by a static list instead of an API search. */
function YearComboField({
  label,
  value,
  onChange,
  roundedClass,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  roundedClass: string;
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(0);
  const wrapRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const filtered = useMemo(() => {
    const query = value.trim();
    if (!query) return YEAR_OPTIONS;
    return YEAR_OPTIONS.filter((y) => String(y).startsWith(query));
  }, [value]);

  useDismissOnOutside(open, wrapRef, () => setOpen(false));

  function pick(year: number) {
    onChange(String(year));
    setOpen(false);
    inputRef.current?.blur();
  }

  return (
    <div ref={wrapRef} className="relative min-w-0 flex-1">
      <FloatingLabelInput
        ref={inputRef}
        type="text"
        inputMode="numeric"
        role="combobox"
        aria-expanded={open}
        aria-autocomplete="list"
        autoComplete="off"
        label={label}
        value={value}
        floatActive={open}
        onChange={(e) => {
          onChange(e.target.value.replace(/[^0-9]/g, '').slice(0, 4));
          setOpen(true);
          setHighlight(0);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={(e) => {
          if (!open || filtered.length === 0) return;
          if (e.key === 'ArrowDown') {
            e.preventDefault();
            setHighlight((h) => Math.min(h + 1, filtered.length - 1));
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setHighlight((h) => Math.max(h - 1, 0));
          } else if (e.key === 'Enter' && filtered[highlight] != null) {
            e.preventDefault();
            pick(filtered[highlight]);
          } else if (e.key === 'Escape') {
            setOpen(false);
          }
        }}
        className={cn('border-0 shadow-none focus:ring-0', roundedClass)}
        rightIcon={
          <Button
            type="button"
            variant="ghost"
            size="icon"
            tabIndex={-1}
            aria-label={label}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => setOpen((v) => !v)}
            className="h-7 w-7 shadow-none hover:bg-transparent"
          >
            <ChevronDownIcon
              size={14}
              className={cn('text-gray-400 transition-transform duration-200', open && 'rotate-180')}
            />
          </Button>
        }
      />
      {open && (
        <ul
          role="listbox"
          className="absolute z-50 mt-1 max-h-60 w-full min-w-[6rem] overflow-auto rounded-xl border border-gray-200 bg-white py-1 shadow-lg"
        >
          {filtered.length === 0 ? (
            <li className="px-3 py-2 text-xs text-gray-400">{t('listing.filters.suggestEmpty')}</li>
          ) : (
            filtered.map((year, index) => (
              <li key={year} role="option" aria-selected={index === highlight}>
                <Button
                  type="button"
                  variant="ghost"
                  onMouseEnter={() => setHighlight(index)}
                  onClick={() => pick(year)}
                  className={cn(
                    'h-auto w-full justify-start rounded-none px-3 py-1.5 text-left text-sm shadow-none',
                    index === highlight ? 'bg-primary-50 text-primary-800' : 'text-gray-800 hover:bg-gray-50',
                  )}
                >
                  {year}
                </Button>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}

/** Min/max pair — joined dual field with floating labels on the outline. `variant="year"`
 * swaps the plain number inputs for `YearComboField`s (type or pick from a real year list). */
export function ConnectedRange({
  groupLabel,
  fromPlaceholder,
  toPlaceholder,
  fromValue,
  toValue,
  onFromChange,
  onToChange,
  variant = 'number',
  className,
  showGroupLabel = false,
}: {
  groupLabel: string;
  fromPlaceholder: string;
  toPlaceholder: string;
  fromValue: string;
  toValue: string;
  onFromChange: (v: string) => void;
  onToChange: (v: string) => void;
  variant?: 'number' | 'year';
  className?: string;
  /** Renders `groupLabel` as a visible leading chip (same as `CompactRange`'s),
   * instead of just an a11y-only `aria-label` — makes it unmistakable this is
   * one isolated range group, not two unrelated fields next to whatever sits
   * beside it. Off by default so the desktop search bar (dense) keeps its
   * current, tighter look; the mobile sheet opts in. */
  showGroupLabel?: boolean;
}) {
  return (
    <div
      className={cn(
        // No overflow-hidden here (unlike CompactRange) — YearComboField's
        // dropdown is an absolutely-positioned descendant of this div, and
        // clipping would hide it. The individual fields' own border-radius
        // classes below don't visibly matter without a distinct fill.
        'flex rounded-lg border border-gray-200 bg-white focus-within:border-primary-600 focus-within:ring-1 focus-within:ring-primary-600/40',
        className,
      )}
      role="group"
      aria-label={groupLabel}
    >
      {showGroupLabel && (
        <span className="flex shrink-0 items-center whitespace-nowrap rounded-l-[7px] border-r border-gray-100 bg-gray-50 px-1.5 text-[11px] font-medium text-gray-600">
          {groupLabel}
        </span>
      )}
      {variant === 'year' ? (
        <YearComboField label={fromPlaceholder} value={fromValue} onChange={onFromChange} roundedClass="rounded-none rounded-l-[7px]" />
      ) : (
        <FloatingLabelInput
          type="number"
          label={fromPlaceholder}
          value={fromValue}
          onChange={(e) => onFromChange(e.target.value)}
          className="rounded-none rounded-l-[7px] border-0 shadow-none focus:ring-0"
        />
      )}
      <span
        className="flex shrink-0 items-center border-x border-gray-100 bg-gray-50 px-1.5 text-xs text-gray-400"
        aria-hidden
      >
        –
      </span>
      {variant === 'year' ? (
        <YearComboField label={toPlaceholder} value={toValue} onChange={onToChange} roundedClass="rounded-none rounded-r-[7px]" />
      ) : (
        <FloatingLabelInput
          type="number"
          label={toPlaceholder}
          value={toValue}
          onChange={(e) => onToChange(e.target.value)}
          className="rounded-none rounded-r-[7px] border-0 shadow-none focus:ring-0"
        />
      )}
    </div>
  );
}

/** Condition / availability toggles — same radius as inputs (`rounded-lg`). */
export function FilterPillGroup({
  options,
  value,
  onChange,
  className,
  pillClassName,
  size = 'sm',
  spread = false,
  ariaLabel,
}: {
  options: { value: string; label: string }[];
  /** `undefined` = nothing highlighted (default “show all”); `''` = user chose “All”. */
  value: string | undefined;
  onChange: (value: string) => void;
  className?: string;
  /** Extra classes merged onto every pill — e.g. a wider `min-w` for a
   * short-label row (single digits) that otherwise reads as cramped. */
  pillClassName?: string;
  size?: 'sm' | 'md';
  /** Grow buttons evenly across available row width */
  spread?: boolean;
  ariaLabel?: string;
}) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className={cn(
        spread ? 'flex w-full min-w-0 gap-1.5' : 'flex flex-wrap gap-1.5',
        className,
      )}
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
              size === 'md' ? 'h-10 px-2 text-xs' : 'h-10 px-1.5 text-xs',
              spread ? 'min-w-0 flex-1 basis-0 justify-center' : 'shrink-0',
              pillClassName,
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
  ariaLabel,
  plain = false,
}: {
  options: { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
  className?: string;
  size?: 'md' | 'sm';
  ariaLabel?: string;
  /** Text tabs — no box or divider borders (header). */
  plain?: boolean;
}) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className={cn(
        'inline-flex overflow-hidden bg-transparent',
        plain ? 'h-8 w-auto items-center gap-1' : 'h-10 w-full rounded-lg border border-gray-200 bg-white',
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
              'relative h-full font-semibold shadow-none',
              plain
                ? 'rounded-md px-2.5 text-sm whitespace-nowrap'
                : cn(
                    // min-w-0 is required alongside flex-1 — without it, a flex
                    // item's default min-width:auto keeps it at its content's
                    // intrinsic width, so a long label (e.g. "Avtosalonlar")
                    // stays wide while short ones shrink, breaking the equal
                    // thirds; truncate lets a squeezed label ellipsize instead.
                    'min-w-0 flex-1 truncate rounded-none',
                    size === 'md' ? 'px-2 text-xs' : 'px-1.5 text-[11px]',
                    i > 0 && 'border-l border-gray-200',
                  ),
              active
                ? plain
                  ? 'bg-transparent text-primary-700 hover:bg-transparent hover:text-primary-800'
                  : 'bg-primary-50 text-primary-800 hover:bg-primary-50'
                : plain
                  ? 'bg-transparent text-gray-500 hover:bg-transparent hover:text-gray-800'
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

interface PrimaryFilterFieldsProps {
  values: CarFilterValues;
  makeId: string;
  set: (key: string, val: string) => void;
  setValues: React.Dispatch<React.SetStateAction<CarFilterValues>>;
  /** Desktop row 1 — Hamısı / Yeni / Sürülmüş */
  conditionOptions?: { value: string; label: string }[];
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
  conditionOptions = [],
  onToggleCredit,
  onToggleBarter,
  dense = false,
  trailing,
}: PrimaryFilterFieldsProps) {
  const { t } = useI18n();
  const loadCities = useLoadCities();
  // Only one of make/model/city's icon-grid panel is open at a time — the
  // one being picked claims the full row instead of squeezing a 4-column
  // grid into a 50% column (mirrors the Flutter app's own coordination).
  const [expandedField, setExpandedField] = useState<'make' | 'model' | 'city' | null>(null);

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
      <div className="space-y-2">
        {/* Row 1: make / model / city / condition / credit+barter */}
        <div className="grid grid-cols-5 items-center gap-1.5">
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
              floatingLabel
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
              value={values.condition}
              onChange={(v) => set('condition', v)}
              options={conditionOptions}
            />
          </div>

          <div className="flex min-w-0 gap-1.5 border-l border-gray-200 pl-2">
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
            'grid items-center gap-2',
            trailing ? 'grid-cols-12' : 'grid-cols-10',
          )}
        >
          <div className="col-span-3">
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
          <div className="col-span-2">
            <FloatingLabelSelect
              aria-label={t('car.body')}
              label={t('car.body')}
              options={bodyOptions}
              value={values.bodyType ?? ''}
              onChange={(e) => set('bodyType', e.target.value)}
            />
          </div>
          <div className="col-span-2">
            <FloatingLabelSelect
              aria-label={t('car.fuel')}
              label={t('car.fuel')}
              options={fuelOptions}
              value={values.fuelType ?? ''}
              onChange={(e) => set('fuelType', e.target.value)}
            />
          </div>
          {trailing ? (
            <div className="col-span-2 flex items-center [&_button]:w-full">{trailing}</div>
          ) : null}
        </div>
      </div>
    );
  }

  // Make claims the full row until it's answered, or while it's actively
  // being (re)picked; once both make and model are set (or just idle
  // pills), they sit side by side at an even 50/50 split — same layout
  // contract as the Flutter app's filter sheet.
  const makeGrid = (
    <FilterOptionGrid
      mode="make"
      label={t('car.make')}
      value={values.make ?? ''}
      onChange={(name) => {
        setValues((prev) => {
          const next: CarFilterValues = { ...prev, make: name };
          if (prev.make !== name) delete next.model;
          return next;
        });
      }}
      expanded={expandedField === 'make'}
      onExpandedChanged={(v) => setExpandedField(v ? 'make' : null)}
    />
  );
  const modelGrid = (
    <FilterOptionGrid
      mode="model"
      makeId={makeId}
      label={t('car.model')}
      value={values.model ?? ''}
      onChange={(name) => set('model', name)}
      expanded={expandedField === 'model'}
      onExpandedChanged={(v) => setExpandedField(v ? 'model' : null)}
    />
  );
  const cityGrid = (
    <FilterOptionGrid
      mode="city"
      label={t('car.location')}
      value={values.location ?? ''}
      onChange={(name) => set('location', name)}
      expanded={expandedField === 'city'}
      onExpandedChanged={(v) => setExpandedField(v ? 'city' : null)}
    />
  );

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-1.5">
        {!values.make?.trim() || expandedField === 'make' ? (
          <div className="col-span-2">{makeGrid}</div>
        ) : expandedField === 'model' ? (
          <div className="col-span-2">{modelGrid}</div>
        ) : (
          <>
            {makeGrid}
            {modelGrid}
          </>
        )}
        {/* Right after make/model — car searchers reach for year and fuel
            type next, before city/price. */}
        <ConnectedRange
          className="col-span-2"
          groupLabel={t('listing.filters.year')}
          // Generic "min"/"maks" here, not the "İl, min"/"Qiymət, min"
          // keys desktop's un-labelled field relies on — the visible
          // group chip already says what this is, so repeating it inside
          // each field would just be noise.
          fromPlaceholder={t('listing.filters.rangeFrom')}
          toPlaceholder={t('listing.filters.rangeTo')}
          fromValue={values.yearMin ?? ''}
          toValue={values.yearMax ?? ''}
          onFromChange={(v) => set('yearMin', v)}
          onToChange={(v) => set('yearMax', v)}
          variant="year"
          showGroupLabel
        />
        <div className="col-span-2">
          <FloatingLabelSelect
            aria-label={t('car.fuel')}
            label={t('car.fuel')}
            options={fuelOptions}
            value={values.fuelType ?? ''}
            onChange={(e) => set('fuelType', e.target.value)}
          />
        </div>
        <div className="col-span-2">{cityGrid}</div>
        <ConnectedRange
          className="col-span-2"
          groupLabel={t('car.price')}
          fromPlaceholder={t('listing.filters.rangeFrom')}
          toPlaceholder={t('listing.filters.rangeTo')}
          fromValue={values.priceMin ?? ''}
          toValue={values.priceMax ?? ''}
          onFromChange={(v) => set('priceMin', v)}
          onToChange={(v) => set('priceMax', v)}
          showGroupLabel
        />
      </div>
      <QuickFilterChips
        spread
        values={values}
        setValues={setValues}
        onToggleCredit={onToggleCredit}
        onToggleBarter={onToggleBarter}
      />
    </div>
  );
}
