import {
  PUBLIC_ORDER_LISTINGS_ENABLED,
  PUBLIC_SHOWROOM_PROGRAM_ENABLED,
} from '@cars/shared/product';
import { cityHubPath, makeHubPath, modelHubPath, yearHubPath } from '@cars/shared/seo';

export type CarFilterValues = Record<string, string>;

export const BODY_TYPE_OPTIONS = [
  { value: 'Sedan', labelKey: 'listing.filters.bodySedan' },
  { value: 'Hetçbek', labelKey: 'listing.filters.bodyHatchback' },
  { value: 'Universal', labelKey: 'listing.filters.bodyWagon' },
  { value: 'Kupe', labelKey: 'listing.filters.bodyCoupe' },
  { value: 'Kabriolet', labelKey: 'listing.filters.bodyCabrio' },
  { value: 'Offroader / SUV', labelKey: 'listing.filters.bodySuv' },
  { value: 'Pikap', labelKey: 'listing.filters.bodyPickup' },
  { value: 'Minivan', labelKey: 'listing.filters.bodyMinivan' },
  { value: 'Mikroavtobus', labelKey: 'listing.filters.bodyMicrobus' },
  { value: 'Furqon', labelKey: 'listing.filters.bodyVan' },
] as const;

/** Hamısı / Satışdadır / Sifarişlə — URL uses availableByOrder=true|false */
export const AVAILABILITY_OPTIONS = [
  { value: '', labelKey: 'listing.filters.availabilityAll' },
  { value: 'false', labelKey: 'listing.filters.availabilityInStock' },
  { value: 'true', labelKey: 'listing.filters.availabilityByOrder' },
] as const;

export const SELLER_TYPE_OPTIONS = [
  { value: '', labelKey: 'listing.filters.sellerAll' },
  { value: 'dealer', labelKey: 'listing.filters.sellerDealers' },
  { value: 'private', labelKey: 'listing.filters.sellerPrivate' },
] as const;

/** Moved to `@cars/shared/cities` (shared with the listing form package). */
export { POPULAR_CITIES } from '@cars/shared/cities';

/** Fallback popular makes if catalog API is unavailable */
export const POPULAR_MAKES_FALLBACK = [
  'Mercedes',
  'BMW',
  'Toyota',
  'Hyundai',
  'Kia',
  'Chevrolet',
  'Volkswagen',
  'Lexus',
  'Audi',
  'Ford',
] as const;

const FILTER_KEYS = [
  'id',
  'make',
  'model',
  'yearMin',
  'yearMax',
  'priceMin',
  'priceMax',
  'mileageMin',
  'mileageMax',
  'fuelType',
  'transmission',
  'condition',
  'bodyType',
  'location',
  'availableByOrder',
  'creditAvailable',
  'barterPossible',
  'color',
  'drivetrain',
  'engineSizeMin',
  'engineSizeMax',
  'horsepowerMin',
  'horsepowerMax',
  'seats',
  'marketId',
  'sellerType',
  'extras',
  'hasHit',
  'painted',
  'forParts',
  'vinVerified',
  'doors',
  'sort',
] as const;

/** Static door count options for advanced search */
export const DOOR_OPTIONS = ['2', '3', '4', '5'] as const;

/** Keys that count toward "active filters" badge (exclude sort) */
const ACTIVE_FILTER_KEYS = FILTER_KEYS.filter((k) => k !== 'sort');

export function countActiveFilters(values: CarFilterValues): number {
  return ACTIVE_FILTER_KEYS.filter((key) => Boolean(values[key]?.trim())).length;
}

export function buildSearchParams(values: CarFilterValues): URLSearchParams {
  const params = new URLSearchParams();
  FILTER_KEYS.forEach((key) => {
    if (key === 'availableByOrder' && !PUBLIC_ORDER_LISTINGS_ENABLED) return;
    if (key === 'sellerType' && !PUBLIC_SHOWROOM_PROGRAM_ENABLED) return;
    const val = values[key]?.trim();
    if (!val) return;
    if (key === 'extras') {
      val.split(',').map((s) => s.trim()).filter(Boolean).forEach((extra) => {
        params.append('extras', extra);
      });
      return;
    }
    if (key === 'engineSizeMin' || key === 'engineSizeMax') {
      const cc = normalizeEngineSizeCc(val);
      if (cc) params.set(key, cc);
      return;
    }
    params.set(key, val);
  });
  return params;
}

export function paramsKeyFrom(initialParams: CarFilterValues): string {
  return new URLSearchParams(
    Object.entries(initialParams).filter(([, v]) => v),
  ).toString();
}

export interface ActiveFilterChip {
  key: string;
  label: string;
}

export function getActiveFilterChips(
  values: CarFilterValues,
  labels: {
    id: string;
    make: string;
    model: string;
    year: string;
    price: string;
    mileage: string;
    fuel: string;
    transmission: string;
    condition: string;
    body: string;
    location: string;
    availabilityInStock: string;
    availabilityByOrder: string;
    credit: string;
    barter: string;
    color: string;
    drivetrain: string;
    engine: string;
    power: string;
    seats: string;
    market: string;
    sellerDealers: string;
    sellerPrivate: string;
    extras: string;
    noHit: string;
    noPainted: string;
    noForParts: string;
    vinVerified: string;
    doors: string;
    fuelLabels: Record<string, string>;
    transmissionLabels: Record<string, string>;
    conditionLabels: Record<string, string>;
    bodyLabels: Record<string, string>;
  },
): ActiveFilterChip[] {
  const chips: ActiveFilterChip[] = [];

  if (values.id) chips.push({ key: 'id', label: `${labels.id}: ${values.id}` });
  if (values.make) chips.push({ key: 'make', label: `${labels.make}: ${values.make}` });
  if (values.model) chips.push({ key: 'model', label: `${labels.model}: ${values.model}` });
  if (values.yearMin || values.yearMax) {
    const from = values.yearMin || '…';
    const to = values.yearMax || '…';
    chips.push({ key: 'year', label: `${labels.year}: ${from}–${to}` });
  }
  if (values.priceMin || values.priceMax) {
    const from = values.priceMin ? `${Number(values.priceMin).toLocaleString('az-AZ')}` : '…';
    const to = values.priceMax ? `${Number(values.priceMax).toLocaleString('az-AZ')}` : '…';
    chips.push({ key: 'price', label: `${labels.price}: ${from}–${to} ₼` });
  }
  if (values.mileageMin || values.mileageMax) {
    const from = values.mileageMin ? Number(values.mileageMin).toLocaleString('az-AZ') : '…';
    const to = values.mileageMax ? Number(values.mileageMax).toLocaleString('az-AZ') : '…';
    chips.push({ key: 'mileage', label: `${labels.mileage}: ${from}–${to} km` });
  }
  if (values.fuelType) {
    chips.push({
      key: 'fuelType',
      label: `${labels.fuel}: ${labels.fuelLabels[values.fuelType] ?? values.fuelType}`,
    });
  }
  if (values.transmission) {
    chips.push({
      key: 'transmission',
      label: `${labels.transmission}: ${labels.transmissionLabels[values.transmission] ?? values.transmission}`,
    });
  }
  if (values.condition) {
    chips.push({
      key: 'condition',
      label: `${labels.condition}: ${labels.conditionLabels[values.condition] ?? values.condition}`,
    });
  }
  if (values.bodyType) {
    chips.push({
      key: 'bodyType',
      label: `${labels.body}: ${labels.bodyLabels[values.bodyType] ?? values.bodyType}`,
    });
  }
  if (values.location) {
    chips.push({ key: 'location', label: `${labels.location}: ${values.location}` });
  }
  if (values.availableByOrder === 'true') {
    chips.push({ key: 'availableByOrder', label: labels.availabilityByOrder });
  } else if (values.availableByOrder === 'false') {
    chips.push({ key: 'availableByOrder', label: labels.availabilityInStock });
  }
  if (values.creditAvailable === 'true') {
    chips.push({ key: 'creditAvailable', label: labels.credit });
  }
  if (values.barterPossible === 'true') {
    chips.push({ key: 'barterPossible', label: labels.barter });
  }
  if (values.color) chips.push({ key: 'color', label: `${labels.color}: ${values.color}` });
  if (values.drivetrain) chips.push({ key: 'drivetrain', label: `${labels.drivetrain}: ${values.drivetrain}` });
  if (values.engineSizeMin || values.engineSizeMax) {
    chips.push({
      key: 'engine',
      label: `${labels.engine}: ${values.engineSizeMin || '…'}–${values.engineSizeMax || '…'}`,
    });
  }
  if (values.horsepowerMin || values.horsepowerMax) {
    chips.push({
      key: 'power',
      label: `${labels.power}: ${values.horsepowerMin || '…'}–${values.horsepowerMax || '…'}`,
    });
  }
  if (values.seats) chips.push({ key: 'seats', label: `${labels.seats}: ${values.seats}` });
  if (values.marketId) chips.push({ key: 'marketId', label: labels.market });
  if (values.sellerType === 'dealer') chips.push({ key: 'sellerType', label: labels.sellerDealers });
  if (values.sellerType === 'private') chips.push({ key: 'sellerType', label: labels.sellerPrivate });
  if (values.extras) {
    chips.push({ key: 'extras', label: `${labels.extras}: ${values.extras.split(',').length}` });
  }
  if (values.hasHit === 'false') chips.push({ key: 'hasHit', label: labels.noHit });
  if (values.painted === 'false') chips.push({ key: 'painted', label: labels.noPainted });
  if (values.forParts === 'false') chips.push({ key: 'forParts', label: labels.noForParts });
  if (values.vinVerified === 'true') chips.push({ key: 'vinVerified', label: labels.vinVerified });
  if (values.doors) chips.push({ key: 'doors', label: `${labels.doors}: ${values.doors}` });

  return chips;
}

export function removeFilterGroup(values: CarFilterValues, chipKey: string): CarFilterValues {
  const next = { ...values };
  if (chipKey === 'year') {
    delete next.yearMin;
    delete next.yearMax;
  } else if (chipKey === 'price') {
    delete next.priceMin;
    delete next.priceMax;
  } else if (chipKey === 'mileage') {
    delete next.mileageMin;
    delete next.mileageMax;
  } else if (chipKey === 'engine') {
    delete next.engineSizeMin;
    delete next.engineSizeMax;
  } else if (chipKey === 'power') {
    delete next.horsepowerMin;
    delete next.horsepowerMax;
  } else {
    delete next[chipKey];
  }
  return next;
}

export function parseExtrasParam(raw: string | undefined): string[] {
  if (!raw?.trim()) return [];
  return raw.split(',').map((s) => s.trim()).filter(Boolean);
}

export function toggleExtraValue(current: string | undefined, extra: string): string {
  const set = new Set(parseExtrasParam(current));
  if (set.has(extra)) set.delete(extra);
  else set.add(extra);
  return [...set].join(',');
}

/** Listings store extras as catalog names or ids — treat both as the same chip. */
export function isExtraSelected(
  selected: string[],
  opt: { id: string; name: string },
): boolean {
  return selected.includes(opt.id) || selected.includes(opt.name);
}

/** URL uses the catalog name so search matches stored listing extras. */
export function toggleExtraOption(
  current: string | undefined,
  opt: { id: string; name: string },
): string {
  const set = new Set(parseExtrasParam(current));
  const selected = set.has(opt.id) || set.has(opt.name);
  set.delete(opt.id);
  set.delete(opt.name);
  if (!selected && opt.name) set.add(opt.name);
  return [...set].join(',');
}

/**
 * Filter field is labelled sm³, listing create uses liters (e.g. 1.6).
 * Values below 30 are treated as liters and converted to cc.
 */
export function normalizeEngineSizeCc(raw: string): string {
  const n = Number(String(raw).trim().replace(',', '.'));
  if (!Number.isFinite(n) || n <= 0) return '';
  const cc = n < 30 ? Math.round(n * 1000) : Math.round(n);
  return String(cc);
}

/** Keep a URL-selected value visible before catalog meta loads. */
export function ensureSelectedOption(
  options: { value: string; label: string }[],
  selected: string | undefined,
): { value: string; label: string }[] {
  const v = selected?.trim();
  if (!v || options.some((o) => o.value === v)) return options;
  return [{ value: v, label: v }, ...options];
}

export function colorOptionsWithSelected(
  catalog: { id: string; hex: string; label: string }[],
  selected: string | undefined,
): { id: string; hex: string; label: string }[] {
  const v = selected?.trim();
  if (!v || catalog.some((c) => c.label.toLowerCase() === v.toLowerCase())) return catalog;
  return [{ id: '__selected', hex: '#9ca3af', label: v }, ...catalog];
}

export function extrasOptionsWithSelected<T extends { id: string; name: string }>(
  catalog: T[],
  selectedCsv: string | undefined,
): Array<T | { id: string; name: string }> {
  const selected = parseExtrasParam(selectedCsv);
  const extras: Array<T | { id: string; name: string }> = [...catalog];
  for (const token of selected) {
    if (!extras.some((o) => o.id === token || o.name === token)) {
      extras.push({ id: token, name: token });
    }
  }
  return extras;
}

/** Normalize Next.js searchParams (string | string[]) into flat filter values. */
export function normalizeFilterParams(
  raw: Record<string, string | string[] | undefined>,
): CarFilterValues {
  const out: CarFilterValues = {};
  for (const [key, value] of Object.entries(raw)) {
    if (value == null) continue;
    if (Array.isArray(value)) {
      const parts = value.map((v) => String(v).trim()).filter(Boolean);
      if (!parts.length) continue;
      out[key] = key === 'extras' ? parts.join(',') : parts[parts.length - 1];
    } else {
      const s = String(value).trim();
      if (s) out[key] = s;
    }
  }
  if (!PUBLIC_ORDER_LISTINGS_ENABLED) {
    delete out.availableByOrder;
  }
  if (!PUBLIC_SHOWROOM_PROGRAM_ENABLED) {
    delete out.sellerType;
  }
  return out;
}

export const ADVANCED_FILTER_KEYS = [
  'yearMin',
  'yearMax',
  'bodyType',
  'fuelType',
  'id',
  'mileageMin',
  'mileageMax',
  'transmission',
  'color',
  'drivetrain',
  'engineSizeMin',
  'engineSizeMax',
  'horsepowerMin',
  'horsepowerMax',
  'seats',
  'doors',
  'marketId',
  'sellerType',
  'extras',
  'hasHit',
  'painted',
  'forParts',
  'vinVerified',
] as const;

export function countAdvancedFilters(values: CarFilterValues): number {
  return ADVANCED_FILTER_KEYS.filter((key) => {
    if (key === 'sellerType' && !PUBLIC_SHOWROOM_PROGRAM_ENABLED) return false;
    return Boolean(values[key]?.trim());
  }).length;
}

/** Toggle a buyer-positive boolean filter stored as "true" | "false" in URL values. */
export function toggleFlagValue(
  current: string | undefined,
  whenOn: 'true' | 'false',
): string | undefined {
  return current === whenOn ? undefined : whenOn;
}

/** Flatten `URLSearchParams` into the record `normalizeFilterParams` expects (repeated keys → arrays). */
export function recordFromSearchParams(
  searchParams: Iterable<[string, string]>,
): Record<string, string | string[] | undefined> {
  const out: Record<string, string | string[]> = {};
  for (const [key, value] of searchParams) {
    const existing = out[key];
    if (existing == null) {
      out[key] = value;
    } else if (Array.isArray(existing)) {
      existing.push(value);
    } else {
      out[key] = [existing, value];
    }
  }
  return out;
}

/** `''` = Hamısı (omit). `'false'` = Satışdadır. `'true'` = Sifarişlə. */
export function applyAvailabilityFilter(
  values: CarFilterValues,
  availableByOrder: string,
): CarFilterValues {
  const next = { ...values };
  if (!availableByOrder) delete next.availableByOrder;
  else next.availableByOrder = availableByOrder;
  return next;
}

/**
 * Prefer path hubs over query strings when the filter set is only make / model / city.
 * Keeps crawl equity on `/elanlar/marka/…` and `/elanlar/sheher/…`.
 */
export function resolveFilterHref(basePath: string, values: CarFilterValues): string {
  const cleaned: CarFilterValues = {};
  for (const [key, val] of Object.entries(values)) {
    const trimmed = val?.trim();
    if (trimmed) cleaned[key] = trimmed;
  }

  const make = cleaned.make;
  const model = cleaned.model;
  const location = cleaned.location;
  const yearMin = cleaned.yearMin;
  const yearMax = cleaned.yearMax;
  const keys = Object.keys(cleaned);
  const hubEligible = basePath === '/elanlar' || basePath === '/';

  if (hubEligible) {
    if (
      make &&
      model &&
      yearMin &&
      yearMax &&
      yearMin === yearMax &&
      keys.every((k) => k === 'make' || k === 'model' || k === 'yearMin' || k === 'yearMax')
    ) {
      return yearHubPath(make, model, yearMin);
    }
    if (make && model && keys.every((k) => k === 'make' || k === 'model')) {
      return modelHubPath(make, model);
    }
    if (make && !model && keys.every((k) => k === 'make')) {
      return makeHubPath(make);
    }
    if (location && !make && !model && keys.every((k) => k === 'location')) {
      return cityHubPath(location);
    }
  }

  const qs = buildSearchParams(cleaned).toString();
  return qs ? `${basePath}?${qs}` : basePath;
}

/** Canonical + robots policy for `/` and `/elanlar` query URLs. */
export function catalogQuerySeoPolicy(
  values: CarFilterValues,
  defaultPath: '/' | '/elanlar',
): { canonicalPath: string; index: boolean } {
  const cleaned: CarFilterValues = {};
  for (const [key, val] of Object.entries(values)) {
    if (key === 'page') continue;
    const trimmed = val?.trim();
    if (trimmed) cleaned[key] = trimmed;
  }

  const make = cleaned.make;
  const model = cleaned.model;
  const location = cleaned.location;
  const yearMin = cleaned.yearMin;
  const yearMax = cleaned.yearMax;
  const keys = Object.keys(cleaned);

  if (keys.length === 0) {
    return { canonicalPath: defaultPath, index: true };
  }
  if (
    make &&
    model &&
    yearMin &&
    yearMax &&
    yearMin === yearMax &&
    keys.every((k) => k === 'make' || k === 'model' || k === 'yearMin' || k === 'yearMax')
  ) {
    return { canonicalPath: yearHubPath(make, model, yearMin), index: true };
  }
  if (make && model && keys.every((k) => k === 'make' || k === 'model')) {
    return { canonicalPath: modelHubPath(make, model), index: true };
  }
  if (make && !model && keys.every((k) => k === 'make')) {
    return { canonicalPath: makeHubPath(make), index: true };
  }
  if (location && !make && !model && keys.every((k) => k === 'location')) {
    return { canonicalPath: cityHubPath(location), index: true };
  }

  return { canonicalPath: defaultPath, index: false };
}
