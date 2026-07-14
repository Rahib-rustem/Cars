import type { ListingFormState } from './listingFormSchema';

export type VehicleFieldId =
  | 'make'
  | 'model'
  | 'year'
  | 'bodyType'
  | 'generation'
  | 'fuelType'
  | 'drivetrain'
  | 'transmission'
  | 'modification'
  | 'seats'
  | 'color'
  | 'market'
  | 'extras';

export const VEHICLE_FIELD_ORDER: VehicleFieldId[] = [
  'make',
  'model',
  'year',
  'bodyType',
  'generation',
  'fuelType',
  'drivetrain',
  'transmission',
  'modification',
  'seats',
  'color',
  'market',
  'extras',
];

const CASCADE_FIELDS: VehicleFieldId[] = [
  'generation',
  'fuelType',
  'drivetrain',
  'transmission',
  'modification',
];

export function vehicleFieldOrder(hasCascade: boolean): VehicleFieldId[] {
  if (hasCascade) return VEHICLE_FIELD_ORDER;
  return VEHICLE_FIELD_ORDER.filter((f) => !CASCADE_FIELDS.includes(f));
}

export function firstIncompleteVehicleField(
  form: ListingFormState,
  skipped: ReadonlySet<VehicleFieldId> = new Set(),
  hasCascade = true,
): VehicleFieldId | 'complete' {
  for (const field of vehicleFieldOrder(hasCascade)) {
    if (skipped.has(field)) continue;
    if (!isVehicleFieldComplete(field, form)) return field;
  }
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
    case 'bodyType':
      return Boolean(form.bodyType);
    case 'generation':
      return Boolean(form.generationId);
    case 'fuelType':
      return Boolean(form.fuelTypeId);
    case 'drivetrain':
      return Boolean(form.drivetrainId);
    case 'transmission':
      return Boolean(form.transmissionId);
    case 'modification':
      return Boolean(form.modificationId);
    case 'seats':
      return Boolean(form.seats);
    case 'color':
      return Boolean(form.color.trim());
    case 'market':
      return Boolean(form.marketId);
    case 'extras':
      return form.extras.length > 0;
    default:
      return false;
  }
}

const VEHICLE_FIELD_EMPTY: Record<VehicleFieldId, Partial<ListingFormState>> = {
  make: { make: '', makeId: '' },
  model: { model: '', modelId: '' },
  year: { year: '' },
  bodyType: { bodyType: '', bodyTypeId: '' },
  generation: { generationId: '', generationName: '' },
  fuelType: { fuelTypeId: '', fuelType: '' },
  drivetrain: { drivetrainId: '', drivetrain: '' },
  transmission: { transmissionId: '', transmission: '' },
  modification: { modificationId: '', engineSize: '', horsepower: '', doors: '' },
  seats: { seats: '' },
  color: { color: '' },
  market: { marketId: '', marketName: '' },
  extras: { extras: [] },
};

export function clearVehicleFieldsFrom(
  field: VehicleFieldId,
  hasCascade: boolean,
): Partial<ListingFormState> {
  const order = vehicleFieldOrder(hasCascade);
  const idx = order.indexOf(field);
  let patch: Partial<ListingFormState> = {};
  for (let i = idx; i < order.length; i++) {
    patch = { ...patch, ...VEHICLE_FIELD_EMPTY[order[i]] };
  }
  return patch;
}

export function vehicleFieldDisplayValue(
  field: VehicleFieldId,
  form: ListingFormState,
  labels?: {
    fuelTypeName?: string;
    drivetrainName?: string;
    transmissionName?: string;
    modificationLabel?: string;
    extrasLabel?: string;
  },
): string {
  switch (field) {
    case 'make':
      return form.make;
    case 'model':
      return form.model;
    case 'year':
      return form.year;
    case 'bodyType':
      return form.bodyType;
    case 'generation':
      return form.generationName || form.generationId;
    case 'fuelType':
      return labels?.fuelTypeName || form.fuelType;
    case 'drivetrain':
      return labels?.drivetrainName || form.drivetrain;
    case 'transmission':
      return labels?.transmissionName || form.transmission;
    case 'modification':
      return labels?.modificationLabel || form.modificationId;
    case 'seats':
      return form.seats;
    case 'color':
      return form.color;
    case 'market':
      return form.marketName || form.marketId;
    case 'extras':
      return labels?.extrasLabel ?? (form.extras.length > 0 ? String(form.extras.length) : '');
    default:
      return '';
  }
}
