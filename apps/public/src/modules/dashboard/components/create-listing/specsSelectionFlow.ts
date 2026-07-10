import type { ListingFormState } from './listingFormSchema';

export type SpecsFieldId = 'price' | 'mileage' | 'engineSpecs' | 'location' | 'description';

export const SPECS_FIELD_ORDER: SpecsFieldId[] = [
  'price',
  'mileage',
  'engineSpecs',
  'location',
  'description',
];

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
      return Boolean(form.description.trim());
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
    case 'description':
      return form.description.length > 48
        ? `${form.description.slice(0, 48)}…`
        : form.description;
    default:
      return '';
  }
}
