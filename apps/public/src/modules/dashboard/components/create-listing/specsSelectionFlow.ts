import { plainTextFromHtml, isEmptyHtml } from '@cars/ui/rich-text-editor';
import type { ListingFormState } from './listingFormSchema';

export type SpecsFieldId = 'price' | 'mileage' | 'engineSpecs' | 'location' | 'description';

export const SPECS_FIELD_ORDER: SpecsFieldId[] = [
  'price',
  'mileage',
  'engineSpecs',
  'location',
  'description',
];

/** Engine specs come from vehicle cascade — skip duplicate step when catalog has generations. */
export function specsFieldOrder(hasCascade: boolean): SpecsFieldId[] {
  if (hasCascade) {
    return SPECS_FIELD_ORDER.filter((field) => field !== 'engineSpecs');
  }
  return SPECS_FIELD_ORDER;
}

export function isSpecsFieldComplete(field: SpecsFieldId, form: ListingFormState): boolean {
  switch (field) {
    case 'price':
      return Boolean(form.price && Number(form.price) > 0);
    case 'mileage':
      return form.mileage !== '' && Number(form.mileage) >= 0;
    case 'engineSpecs':
      return Boolean(form.fuelType && form.transmission);
    case 'location':
      return Boolean(form.location.trim());
    case 'description':
      return !isEmptyHtml(form.description);
    default:
      return false;
  }
}

export function firstIncompleteSpecsField(
  form: ListingFormState,
  skipped: ReadonlySet<SpecsFieldId> = new Set(),
): SpecsFieldId | 'complete' {
  for (const field of SPECS_FIELD_ORDER) {
    if (field === 'description' && skipped.has('description')) continue;
    if (!isSpecsFieldComplete(field, form)) return field;
  }
  return 'complete';
}

const SPECS_FIELD_EMPTY: Record<SpecsFieldId, Partial<ListingFormState>> = {
  price: { price: '' },
  mileage: { mileage: '' },
  engineSpecs: { fuelType: '', transmission: '', engineSize: '', horsepower: '' },
  location: { location: '' },
  description: { description: '' },
};

export function clearSpecsFieldsFrom(field: SpecsFieldId): Partial<ListingFormState> {
  const idx = SPECS_FIELD_ORDER.indexOf(field);
  let patch: Partial<ListingFormState> = {};
  for (let i = idx; i < SPECS_FIELD_ORDER.length; i++) {
    patch = { ...patch, ...SPECS_FIELD_EMPTY[SPECS_FIELD_ORDER[i]] };
  }
  return patch;
}

export function specsFieldDisplayValue(
  field: SpecsFieldId,
  form: ListingFormState,
  labels: { fuel?: string; transmission?: string },
): string {
  switch (field) {
    case 'price':
      return form.price ? `${Number(form.price).toLocaleString()} AZN` : '';
    case 'mileage':
      return form.mileage ? `${Number(form.mileage).toLocaleString()} km` : '';
    case 'engineSpecs': {
      const parts = [
        labels.fuel,
        form.engineSize ? `${form.engineSize} L` : '',
        form.horsepower ? `${form.horsepower} HP` : '',
        labels.transmission,
      ].filter(Boolean);
      return parts.join(' · ');
    }
    case 'location':
      return form.location;
    case 'description': {
      const text = plainTextFromHtml(form.description);
      return text.length > 48 ? `${text.slice(0, 48)}…` : text;
    }
    default:
      return '';
  }
}
