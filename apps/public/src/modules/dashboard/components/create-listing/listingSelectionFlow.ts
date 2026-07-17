import { plainTextFromHtml, isEmptyHtml } from '@cars/ui/rich-text-editor';
import type { ListingFormState } from './listingFormSchema';
import {
  firstIncompleteVehicleField,
  isVehicleFieldComplete,
  vehicleFieldDisplayValue,
  type VehicleFieldId,
  VEHICLE_FIELD_ORDER,
} from './vehicleSelectionFlow';

export type ListingFieldId =
  | VehicleFieldId
  | 'price'
  | 'mileage'
  | 'engineSpecs'
  | 'location'
  | 'description'
  | 'media';

export const LISTING_FIELD_ORDER: ListingFieldId[] = [
  ...VEHICLE_FIELD_ORDER,
  'price',
  'mileage',
  'engineSpecs',
  'location',
  'description',
  'media',
];

export function isListingFieldComplete(field: ListingFieldId, form: ListingFormState): boolean {
  if (isVehicleField(field)) {
    return isVehicleFieldComplete(field, form);
  }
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
    case 'media':
      return form.imageUrls.length > 0;
    default:
      return false;
  }
}

function isVehicleField(field: ListingFieldId): field is VehicleFieldId {
  return (VEHICLE_FIELD_ORDER as readonly string[]).includes(field);
}

export function firstIncompleteListingField(
  form: ListingFormState,
  skipped: ReadonlySet<ListingFieldId> = new Set(),
): ListingFieldId | 'complete' {
  const vehicleNext = firstIncompleteVehicleField(form, skipped as ReadonlySet<VehicleFieldId>);
  if (vehicleNext !== 'complete') return vehicleNext;

  if (!isListingFieldComplete('price', form)) return 'price';
  if (!isListingFieldComplete('mileage', form)) return 'mileage';
  if (!isListingFieldComplete('engineSpecs', form)) return 'engineSpecs';
  if (!isListingFieldComplete('location', form)) return 'location';
  if (!isListingFieldComplete('description', form) && !skipped.has('description')) return 'description';
  if (!isListingFieldComplete('media', form)) return 'media';
  return 'complete';
}

export function listingFieldDisplayValue(
  field: ListingFieldId,
  form: ListingFormState,
  labels: {
    condition?: string;
    fuel?: string;
    transmission?: string;
    photoCount?: string;
    hasVideo?: string;
  },
): string {
  if (isVehicleField(field)) {
    return vehicleFieldDisplayValue(field, form);
  }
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
      return text.length > 60 ? `${text.slice(0, 60)}…` : text;
    }
    case 'media': {
      const count = labels.photoCount ?? `${form.imageUrls.length}`;
      return form.videoUrl ? `${count} · ${labels.hasVideo ?? 'Video'}` : count;
    }
    default:
      return '';
  }
}
