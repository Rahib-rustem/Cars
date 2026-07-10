import type { ListingFormState } from './listingFormSchema';

export type VehicleFieldId = 'make' | 'model' | 'year' | 'condition' | 'bodyType' | 'color';

export const VEHICLE_FIELD_ORDER: VehicleFieldId[] = [
  'make',
  'model',
  'year',
  'condition',
  'bodyType',
  'color',
];

export function firstIncompleteVehicleField(
  form: ListingFormState,
  skipped: ReadonlySet<VehicleFieldId> = new Set(),
): VehicleFieldId | 'complete' {
  if (!form.makeId) return 'make';
  if (!form.modelId) return 'model';
  if (!form.year) return 'year';
  if (!form.condition) return 'condition';
  if (!form.bodyType && !skipped.has('bodyType')) return 'bodyType';
  if (!form.color.trim()) return 'color';
  return 'complete';
}

export function isVehicleFieldComplete(field: VehicleFieldId, form: ListingFormState): boolean {
  switch (field) {
    case 'make':
      return Boolean(form.makeId);
    case 'model':
      return Boolean(form.modelId);
    case 'year':
      return Boolean(form.year);
    case 'condition':
      return Boolean(form.condition);
    case 'bodyType':
      return Boolean(form.bodyType);
    case 'color':
      return Boolean(form.color.trim());
    default:
      return false;
  }
}

export function vehicleFieldDisplayValue(
  field: VehicleFieldId,
  form: ListingFormState,
  conditionLabel?: string,
): string {
  switch (field) {
    case 'make':
      return form.make;
    case 'model':
      return form.model;
    case 'year':
      return form.year;
    case 'condition':
      return conditionLabel ?? form.condition;
    case 'bodyType':
      return form.bodyType;
    case 'color':
      return form.color;
    default:
      return '';
  }
}
