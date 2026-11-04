import type { CreateCarRequest, CustomsOrigin, FuelType, Transmission, CarCondition, PriceCurrency } from '@cars/types';
import { LISTING_MEDIA } from '@cars/shared/media';
import { containsProfanePersonName, convertForeignToAzn } from '@cars/shared';
import { getUploadedImageDimensions } from '@/shared/hooks/useMediaUpload';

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
  bodyTypeId:  string;
  generationId: string;
  generationName: string;
  fuelTypeId:  string;
  drivetrainId: string;
  drivetrain:  string;
  transmissionId: string;
  modificationId: string;
  color:       string;
  marketId:    string;
  marketName:  string;
  extras:      string[];

  // Step 2 — Specs
  price:       string;
  priceCurrency: PriceCurrency;
  /** Always stored as kilometres; UI may display miles via mileageUnit. */
  mileage:     string;
  mileageUnit: 'km' | 'mi';
  fuelType:    FuelType | '';
  transmission: Transmission | '';
  engineSize:  string;
  horsepower:  string;
  /** Electric/plug-in hybrid only, kWh. */
  batteryCapacity: string;
  doors:       string;
  seats:       string;
  vin:         string;
  location:    string;
  description: string;

  // Vehicle history / condition flags (independent of NEW/USED)
  hasHit:   boolean;
  painted:  boolean;
  forParts: boolean;

  // Contact (listing-level)
  contactName:  string;
  contactPhone: string;
  contactEmail: string;

  // Badges
  isOfficial:       boolean;
  hasShowroom:      boolean;
  vinVerified:      boolean;
  availableByOrder: boolean;
  /**
   * By-order checkbox (on by default, as on the source): customs is in the price, which is then the
   * total. Off: the price is the delivered-to-Baku price and buyers see the customs estimate on top.
   */
  customsIncluded: boolean;
  /** By-order: made in / shipped from. Defaults to OTHER (by-order imports are almost all non-CIS). */
  customsOrigin: CustomsOrigin | '';
  /** By-order, customs included: price delivered to Baku before customs ("Bakı təhvili"), optional. */
  bakuDeliveryPrice: string;
  bakuDeliveryPriceCurrency: PriceCurrency;
  creditAvailable:  boolean;
  barterPossible:   boolean;

  // Step 3 — Media (handled separately via upload)
  imageUrls: string[];
  videoUrl:  string;
}

export const EMPTY_FORM: ListingFormState = {
  make: '', makeId: '', model: '', modelId: '', year: '', condition: '', bodyType: '', bodyTypeId: '',
  generationId: '', generationName: '', fuelTypeId: '', drivetrainId: '', drivetrain: '',
  transmissionId: '', modificationId: '', color: '', marketId: '', marketName: '', extras: [],
  price: '', priceCurrency: 'AZN', mileage: '', mileageUnit: 'km', fuelType: '', transmission: '',
  engineSize: '', horsepower: '', batteryCapacity: '', doors: '', seats: '',
  vin: '', location: '', description: '',
  hasHit: false, painted: false, forParts: false,
  contactName: '', contactPhone: '', contactEmail: '',
  isOfficial: false, hasShowroom: false, vinVerified: false,
  availableByOrder: false, customsIncluded: true, customsOrigin: 'OTHER', bakuDeliveryPrice: '', bakuDeliveryPriceCurrency: 'USD',
  creditAvailable: false, barterPossible: false,
  imageUrls: [], videoUrl: '',
};

export function deriveConditionFromMileage(mileage: string): CarCondition {
  const km = Number(mileage);
  if (mileage === '' || Number.isNaN(km)) return 'USED';
  return km === 0 ? 'NEW' : 'USED';
}

export function formToRequest(f: ListingFormState): CreateCarRequest {
  const vin = normalizeVin(f.vin);
  return {
    make:         f.make,
    model:        f.model,
    year:         Number(f.year),
    price:        Number(f.price),
    priceCurrency: f.priceCurrency,
    mileage:      Number(f.mileage),
    mileageUnit:  f.mileageUnit,
    color:        f.color,
    fuelType:     f.fuelType as FuelType,
    transmission: f.transmission as Transmission,
    condition:    deriveConditionFromMileage(f.mileage),
    bodyType:     f.bodyType   || undefined,
    engineSize:   f.engineSize ? Number(f.engineSize) * 1000 : undefined,
    horsepower:   f.horsepower ? Number(f.horsepower) : undefined,
    batteryCapacity: f.batteryCapacity ? Number(f.batteryCapacity) : undefined,
    doors:        f.doors      ? Number(f.doors)      : undefined,
    seats:        f.seats      ? Number(f.seats)      : undefined,
    generationId: f.generationId || undefined,
    modificationId: f.modificationId || undefined,
    drivetrain:   f.drivetrain || undefined,
    marketId:     f.marketId || undefined,
    extras:       f.extras.length > 0 ? f.extras : undefined,
    vin:          vin || undefined,
    // By-order cars are not in a city yet — shown as "Xaricdən gətirilir", no city asked.
    location:     f.availableByOrder ? undefined : f.location || undefined,
    description:  f.description || undefined,
    contactName:  f.contactName.trim(),
    contactPhone: normalizeAzPhone(f.contactPhone),
    contactEmail: f.contactEmail.trim() || undefined,
    isOfficial:       f.isOfficial,
    hasShowroom:      f.hasShowroom,
    vinVerified:      false,
    availableByOrder: f.availableByOrder,
    customsIncluded:  f.availableByOrder ? f.customsIncluded : null,
    // Estimated for every by-order listing (buyers see it either way) — OTHER unless chosen.
    customsOrigin:    f.availableByOrder ? f.customsOrigin || 'OTHER' : null,
    bakuDeliveryPrice: bakuDeliveryOf(f),
    bakuDeliveryPriceCurrency: bakuDeliveryOf(f) == null ? null : f.bakuDeliveryPriceCurrency,
    creditAvailable:  f.creditAvailable,
    barterPossible:   f.barterPossible,
    hasHit:   f.hasHit,
    painted:  f.painted,
    forParts: f.forParts,
    imageUrls: f.imageUrls.length > 0 ? f.imageUrls : undefined,
    videoUrl:  f.videoUrl || undefined,
    imageDimensions: f.imageUrls
      .map((url) => {
        const dim = getUploadedImageDimensions(url);
        return dim ? { url, width: dim.width, height: dim.height } : null;
      })
      .filter((d): d is { url: string; width: number; height: number } => d !== null),
  };
}

export function deriveConditionFromYear(year: string, current: CarCondition | ''): CarCondition | '' {
  const y = Number(year);
  if (!year || Number.isNaN(y)) return current;
  const thisYear = new Date().getFullYear();
  if (y < thisYear) return 'USED';
  return current || 'NEW';
}

export interface ValidateDetailsOptions {
  hasMods?: boolean;
  hasMarkets?: boolean;
}

export function validateStep1(
  f: ListingFormState,
  hasCascade = true,
  options: ValidateDetailsOptions = {},
): string[] {
  const errors: string[] = [];
  if (!f.makeId && !f.make.trim()) errors.push('make');
  if (!f.modelId && !f.model.trim()) errors.push('model');
  if (!f.year || isNaN(Number(f.year)) || Number(f.year) < 1900 || Number(f.year) > new Date().getFullYear() + 1) {
    errors.push('year');
  }
  if (!f.bodyTypeId && !f.bodyType.trim()) errors.push('body');

  if (hasCascade) {
    if (!f.generationId) errors.push('generation');
    if (!f.fuelType && !f.fuelTypeId) errors.push('fuelType');
    if (!f.drivetrainId) errors.push('drivetrain');
    if (!f.transmission && !f.transmissionId) errors.push('transmission');
    if (options.hasMods && !f.modificationId) errors.push('modification');
  } else {
    if (!f.fuelType) errors.push('fuelType');
    if (!f.engineSize.trim()) errors.push('engineSize');
    if (!f.horsepower.trim()) errors.push('horsepower');
    if (!f.transmission) errors.push('transmission');
  }

  if (!f.color.trim()) errors.push('color');
  if (options.hasMarkets && !f.marketId) errors.push('market');
  return errors;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Optional profile email — empty is valid. */
export function isValidOptionalEmail(raw: string): boolean {
  const email = raw.trim();
  if (!email) return true;
  return EMAIL_RE.test(email);
}


import {
  formatAzPhoneDisplay,
  normalizeAzPhone,
  parseAzPhoneInput,
} from '@/shared/utils/azPhone';

export { formatAzPhoneDisplay, normalizeAzPhone, parseAzPhoneInput };

export function validateStep2(f: ListingFormState): string[] {
  const errors: string[] = [];
  if (!f.price || Number(f.price) <= 0) errors.push('price');
  if (f.mileage === '' || Number(f.mileage) < 0) errors.push('mileage');
  if (
    deriveConditionFromMileage(f.mileage) === 'NEW'
    && (f.hasHit || f.painted || f.forParts)
  ) {
    errors.push('condition');
  }
  if (!f.availableByOrder && !f.location.trim()) errors.push('location');
  if (!isValidOptionalVin(f.vin)) errors.push('vin');
  if (!f.contactName.trim()) {
    errors.push('contactName');
  } else if (containsProfanePersonName(f.contactName)) {
    errors.push('contactNameProfane');
  }
  if (!normalizeAzPhone(f.contactPhone)) errors.push('contactPhone');
  if (f.availableByOrder && orderListingMissingFields(f).length > 0) errors.push('orderSpecs');
  // The estimate is shown only when customs is NOT in the price.
  if (f.availableByOrder && !f.customsIncluded && !f.customsOrigin) errors.push('customsOrigin');
  if (bakuDeliveryAbovePrice(f)) errors.push('bakuDelivery');
  return errors;
}

/** The delivered price sent with a by-order, customs-included listing; null otherwise or when empty. */
type DeliveryFields = Pick<
  ListingFormState,
  'availableByOrder' | 'customsIncluded' | 'bakuDeliveryPrice' | 'bakuDeliveryPriceCurrency' | 'price' | 'priceCurrency'
>;

export function bakuDeliveryOf(f: DeliveryFields): number | null {
  if (!f.availableByOrder || !f.customsIncluded) return null;
  const n = Number(f.bakuDeliveryPrice);
  return f.bakuDeliveryPrice.trim() && Number.isFinite(n) && n > 0 ? n : null;
}

/** Same rule as the server (LISTING_ORDER_DELIVERY_ABOVE_PRICE): customs = price − delivered ≥ 0. */
export function bakuDeliveryAbovePrice(f: DeliveryFields): boolean {
  const delivery = bakuDeliveryOf(f);
  const priceAzn = convertForeignToAzn(Number(f.price), f.priceCurrency) ?? Number(f.price);
  if (delivery == null || !(priceAzn > 0)) return false;
  const deliveryAzn = convertForeignToAzn(delivery, f.bakuDeliveryPriceCurrency) ?? delivery;
  return deliveryAzn > priceAzn;
}

export type OrderListingField = 'year' | 'fuelType' | 'engineSize' | 'price';

/**
 * Fields the customs calculator needs before a listing can be marked Sifarişlə (by-order).
 * Engine size is optional only for electric cars — same rule as the government calculator.
 */
export function orderListingMissingFields(
  f: Pick<ListingFormState, 'year' | 'fuelType' | 'engineSize' | 'price'>,
): OrderListingField[] {
  const missing: OrderListingField[] = [];
  const year = Number(f.year);
  if (!f.year || !Number.isInteger(year) || year <= 0) missing.push('year');
  if (!f.fuelType) missing.push('fuelType');
  const litres = Number(f.engineSize);
  const hasEngine = Boolean(f.engineSize) && Number.isFinite(litres) && litres > 0;
  if (!hasEngine && f.fuelType !== 'ELECTRIC') missing.push('engineSize');
  const price = Number(f.price);
  if (!f.price || !Number.isFinite(price) || price <= 0) missing.push('price');
  return missing;
}

/** Uppercase VIN without spaces/dashes. Empty string stays empty. */
export function normalizeVin(raw: string): string {
  return raw.replace(/[\s-]/g, '').toUpperCase();
}

/**
 * Optional VIN: empty is OK; if provided must be ISO-style 17 chars
 * (letters I, O, Q excluded).
 */
export function isValidOptionalVin(raw: string): boolean {
  const vin = normalizeVin(raw);
  if (!vin) return true;
  return /^[A-HJ-NPR-Z0-9]{17}$/.test(vin);
}

/** Combined vehicle + specs validation for the single-page details form. */
export function validateDetails(
  f: ListingFormState,
  hasCascade = true,
  options: ValidateDetailsOptions = {},
): string[] {
  return [...validateStep1(f, hasCascade, options), ...validateStep2(f)];
}

/** Core vehicle identity + drivetrain path ready (color / price not required). */
export function isVehicleCoreReady(
  f: ListingFormState,
  hasCascade: boolean,
  hasMods: boolean,
): boolean {
  if (!f.make.trim() || !f.model.trim() || !f.year.trim()) return false;
  if (hasCascade) {
    return Boolean(
      f.generationId
      && f.fuelTypeId
      && f.drivetrainId
      && f.transmissionId
      && (!hasMods || f.modificationId),
    );
  }
  const bodySelected = Boolean(f.bodyType.trim() || f.bodyTypeId.trim());
  return Boolean(bodySelected && f.fuelType && f.transmission);
}

export function validateStep3(f: ListingFormState): string[] {
  const errors: string[] = [];
  // Guest pending files are already represented as blob URLs in imageUrls.
  const imageCount = f.imageUrls.length;
  const minImages = f.availableByOrder ? 7 : LISTING_MEDIA.minImages;
  if (imageCount < minImages || imageCount > LISTING_MEDIA.maxImages) errors.push('photos');
  return errors;
}

export function resetVehicleCascadeFields(): Partial<ListingFormState> {
  return {
    bodyType: '',
    bodyTypeId: '',
    generationId: '',
    generationName: '',
    fuelTypeId: '',
    drivetrainId: '',
    drivetrain: '',
    transmissionId: '',
    modificationId: '',
    fuelType: '',
    transmission: '',
    engineSize: '',
    horsepower: '',
    batteryCapacity: '',
    doors: '',
    seats: '',
  };
}

/** Every field a `patch()` call can touch that's relevant to the vehicle
 * cascade's auto-select-and-scroll flow — used only to tell a fresh pick
 * apart from an explicit clear (see {@link classifyCascadePatch}). */
const CASCADE_KEYS: (keyof ListingFormState)[] = [
  'makeId', 'make',
  'modelId', 'model',
  'year',
  'bodyTypeId', 'bodyType',
  'generationId',
  'fuelTypeId', 'fuelType',
  'drivetrainId', 'drivetrain',
  'transmissionId', 'transmission',
  'modificationId',
  'color',
  'marketId',
  'seats',
];

export type CascadePatchKind = 'pick' | 'clear' | null;

/**
 * Classifies a `patch()` update as a fresh selection ("pick") or an
 * explicit clear, looking only at the cascade-relevant keys it touches.
 * Every picker in this form resets its downstream fields to '' in the
 * *same* patch call as setting its own field (e.g. picking a body type
 * also clears generation/fuelType/... in one call), and every clear
 * button does the same in the other direction — so "any tracked field
 * going truthy in this patch" is always exactly "the user made a new
 * choice", even when other tracked fields in the same call are being
 * reset to '' as a side effect of that choice.
 */
export function classifyCascadePatch(update: Partial<ListingFormState>): CascadePatchKind {
  let sawClear = false;
  for (const key of CASCADE_KEYS) {
    if (!(key in update)) continue;
    if (update[key]) return 'pick';
    sawClear = true;
  }
  return sawClear ? 'clear' : null;
}

export function contactPrefillFromUser(user: {
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
}): Partial<ListingFormState> {
  const name = `${user.firstName} ${user.lastName}`.trim();
  let phone = user.phone?.trim() || '';
  if (phone && !phone.startsWith('+') && /^\d+$/.test(phone)) {
    phone = `+${phone}`;
  }

  return {
    ...(name ? { contactName: name } : {}),
    ...(phone ? { contactPhone: phone } : {}),
  };
}

/** Merge account/dealer profile into contact prefill (logged-in create flow). */
export function mergeContactPrefill(
  base: Partial<ListingFormState>,
  extra: { name?: string | null; phone?: string | null },
): Partial<ListingFormState> {
  const name = base.contactName?.trim() || extra.name?.trim() || '';
  const phone = base.contactPhone?.trim() || extra.phone?.trim() || '';
  return {
    ...(name ? { contactName: name } : {}),
    ...(phone ? { contactPhone: phone } : {}),
  };
}
