export type CarFilterValues = Record<string, string>;

export const POPULAR_MAKES = [
  'BMW',
  'Mercedes-Benz',
  'Toyota',
  'Hyundai',
  'Kia',
  'Chevrolet',
  'Volkswagen',
  'Lexus',
] as const;

export const PRICE_PRESETS = [20000, 40000, 60000, 100000, 150000] as const;
export const YEAR_PRESETS = [2024, 2020, 2018, 2015, 2010] as const;
export const POPULAR_CITIES = ['Bakı', 'Gəncə', 'Sumqayıt', 'Mingəçevir', 'Şirvan'] as const;

const FILTER_KEYS = [
  'make',
  'model',
  'yearMin',
  'yearMax',
  'priceMin',
  'priceMax',
  'mileageMax',
  'fuelType',
  'transmission',
  'condition',
  'location',
] as const;

export function countActiveFilters(values: CarFilterValues): number {
  return FILTER_KEYS.filter((key) => Boolean(values[key]?.trim())).length;
}

export function buildSearchParams(values: CarFilterValues): URLSearchParams {
  const params = new URLSearchParams();
  FILTER_KEYS.forEach((key) => {
    const val = values[key]?.trim();
    if (val) params.set(key, val);
  });
  params.set('page', '0');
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
    make: string;
    model: string;
    year: string;
    price: string;
    mileage: string;
    fuel: string;
    transmission: string;
    condition: string;
    location: string;
    fuelLabels: Record<string, string>;
    transmissionLabels: Record<string, string>;
    conditionLabels: Record<string, string>;
  },
): ActiveFilterChip[] {
  const chips: ActiveFilterChip[] = [];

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
  if (values.mileageMax) {
    chips.push({
      key: 'mileageMax',
      label: `${labels.mileage}: ≤ ${Number(values.mileageMax).toLocaleString('az-AZ')} km`,
    });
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
  if (values.location) {
    chips.push({ key: 'location', label: `${labels.location}: ${values.location}` });
  }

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
  } else {
    delete next[chipKey];
  }
  return next;
}
