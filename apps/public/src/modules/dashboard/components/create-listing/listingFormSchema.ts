import type { CreateCarRequest, FuelType, Transmission, CarCondition } from '@cars/types';

/** Shape of the multi-step form state — all fields optional until submitted */
export interface ListingFormState {
  // Step 1 — Vehicle
  make:        string;
  makeId:      string;
  model:       string;
  modelId:     string;
  year:        string;
  condition:   CarCondition | '';
  bodyType:    string;
  color:       string;

  // Step 2 — Specs
  price:       string;
  mileage:     string;
  fuelType:    FuelType | '';
  transmission: Transmission | '';
  engineSize:  string;
  horsepower:  string;
  doors:       string;
  seats:       string;
  vin:         string;
  location:    string;
  description: string;

  // Badges
  isOfficial:       boolean;
  hasShowroom:      boolean;
  vinVerified:      boolean;
  availableByOrder: boolean;
  creditAvailable:  boolean;
  creditRate:       string;
  barterPossible:   boolean;

  // Step 3 — Media (handled separately via upload)
  imageUrls: string[];
  videoUrl:  string;
}

export const EMPTY_FORM: ListingFormState = {
  make: '', makeId: '', model: '', modelId: '', year: '', condition: '', bodyType: '', color: '',
  price: '', mileage: '', fuelType: '', transmission: '',
  engineSize: '', horsepower: '', doors: '', seats: '',
  vin: '', location: '', description: '',
  isOfficial: false, hasShowroom: false, vinVerified: false,
  availableByOrder: false, creditAvailable: false, creditRate: '', barterPossible: false,
  imageUrls: [], videoUrl: '',
};

export function formToRequest(f: ListingFormState): CreateCarRequest {
  return {
    make:         f.make,
    model:        f.model,
    year:         Number(f.year),
    price:        Number(f.price),
    mileage:      Number(f.mileage),
    color:        f.color,
    fuelType:     f.fuelType as FuelType,
    transmission: f.transmission as Transmission,
    condition:    f.condition as CarCondition,
    bodyType:     f.bodyType   || undefined,
    engineSize:   f.engineSize ? Number(f.engineSize) * 1000 : undefined,
    horsepower:   f.horsepower ? Number(f.horsepower) : undefined,
    doors:        f.doors      ? Number(f.doors)      : undefined,
    seats:        f.seats      ? Number(f.seats)      : undefined,
    vin:          f.vin        || undefined,
    location:     f.location   || undefined,
    description:  f.description || undefined,
    isOfficial:       f.isOfficial,
    hasShowroom:      f.hasShowroom,
    vinVerified:      f.vinVerified,
    availableByOrder: f.availableByOrder,
    creditAvailable:  f.creditAvailable,
    creditRate:       f.creditRate ? Number(f.creditRate) : undefined,
    barterPossible:   f.barterPossible,
    imageUrls: f.imageUrls.length > 0 ? f.imageUrls : undefined,
    videoUrl:  f.videoUrl || undefined,
  };
}

export function deriveConditionFromYear(year: string, current: CarCondition | ''): CarCondition | '' {
  const y = Number(year);
  if (!year || Number.isNaN(y)) return current;
  const thisYear = new Date().getFullYear();
  if (y < thisYear) return 'USED';
  return current || 'NEW';
}

export function validateStep1(f: ListingFormState): string[] {
  const errors: string[] = [];
  if (!f.make.trim())           errors.push('make');
  if (!f.model.trim())          errors.push('model');
  if (!f.year || isNaN(Number(f.year)) || Number(f.year) < 1900 || Number(f.year) > new Date().getFullYear() + 1) errors.push('year');
  if (!f.condition)             errors.push('condition');
  if (!f.color.trim())          errors.push('color');
  return errors;
}

export function validateStep2(f: ListingFormState): string[] {
  const errors: string[] = [];
  if (!f.price || Number(f.price) <= 0)   errors.push('price');
  if (!f.mileage || Number(f.mileage) < 0) errors.push('mileage');
  if (!f.fuelType)                         errors.push('fuelType');
  if (!f.transmission)                     errors.push('transmission');
  if (!f.location.trim())                  errors.push('location');
  return errors;
}

export function validateStep3(f: ListingFormState): string[] {
  const errors: string[] = [];
  if (f.imageUrls.length === 0) errors.push('photos');
  return errors;
}
