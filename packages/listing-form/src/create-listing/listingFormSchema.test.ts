import { describe, expect, it } from 'vitest';
import type { Car } from '@cars/types';
import {
  classifyCascadePatch,
  EMPTY_FORM,
  formToRequest,
  listingToForm,
  orderListingMissingFields,
  resetVehicleCascadeFields,
  validateListingEdit,
  validateStep1,
  validateStep2,
  type ListingFormState,
} from './listingFormSchema';

function readyPriceForm(overrides: Partial<ListingFormState> = {}): ListingFormState {
  return {
    ...EMPTY_FORM,
    price: '25000',
    mileage: '12000',
    location: 'Bakı',
    contactName: 'Rahib',
    contactPhone: '+994501112233',
    ...overrides,
  };
}

const orderSpecs: Partial<ListingFormState> = {
  year: '2020',
  fuelType: 'GASOLINE',
  engineSize: '2.0',
};

describe('orderListingMissingFields', () => {
  it('needs year, fuel type, engine size and price for the customs calculator', () => {
    expect(orderListingMissingFields({ year: '', fuelType: '', engineSize: '', price: '' })).toEqual([
      'year',
      'fuelType',
      'engineSize',
      'price',
    ]);
  });

  it('lets an electric car skip the engine size', () => {
    expect(orderListingMissingFields({ year: '2022', fuelType: 'ELECTRIC', engineSize: '', price: '30000' })).toEqual([]);
  });

  it('rejects zero / non-numeric values', () => {
    expect(orderListingMissingFields({ year: 'abc', fuelType: 'DIESEL', engineSize: '0', price: '0' })).toEqual([
      'year',
      'engineSize',
      'price',
    ]);
  });

  it('is empty once everything is filled', () => {
    expect(orderListingMissingFields({ year: '2020', fuelType: 'GASOLINE', engineSize: '1.6', price: '20000' })).toEqual([]);
  });
});

describe('validateStep2 by-order costs', () => {
  it('asks nothing extra of an in-stock listing', () => {
    const errors = validateStep2(readyPriceForm());
    expect(errors).not.toContain('orderSpecs');
  });

  it('blocks a by-order listing the customs calculator cannot estimate', () => {
    expect(validateStep2(readyPriceForm({ availableByOrder: true }))).toContain('orderSpecs');
    expect(validateStep2(readyPriceForm({ availableByOrder: true, ...orderSpecs }))).not.toContain('orderSpecs');
  });

  it('origin defaults to "other countries" for a new listing', () => {
    expect(EMPTY_FORM.customsOrigin).toBe('OTHER');
  });

  it('a by-order listing needs an origin — customs is always computed for it', () => {
    const base = readyPriceForm({ availableByOrder: true, ...orderSpecs });
    expect(validateStep2({ ...base, customsOrigin: '' })).toContain('customsOrigin');
    expect(validateStep2({ ...base, customsOrigin: 'OTHER' })).not.toContain('customsOrigin');
  });

});

describe('formToRequest by-order price (2026-11-04: customs always computed)', () => {
  const vehicle: Partial<ListingFormState> = {
    make: 'Hyundai',
    model: 'Tucson',
    transmission: 'AUTOMATIC',
    ...orderSpecs,
  };

  it('sends customs as not in the price, the origin for the estimate, no delivered price and no city', () => {
    const request = formToRequest(
      readyPriceForm({ ...vehicle, availableByOrder: true, location: 'Bakı', customsOrigin: 'FREE_TRADE' }),
    );
    expect(request.availableByOrder).toBe(true);
    expect(request.customsIncluded).toBe(false);
    expect(request.customsOrigin).toBe('FREE_TRADE');
    expect(request).not.toHaveProperty('bakuDeliveryPrice');
    expect(request.location).toBeUndefined();
    expect(request).not.toHaveProperty('transportIncluded');
  });

  it('clears everything on an in-stock listing even with leftover answers, and keeps the city', () => {
    const request = formToRequest(
      readyPriceForm({ ...vehicle, availableByOrder: false, location: 'Bakı', customsOrigin: 'FREE_TRADE' }),
    );
    expect(request.availableByOrder).toBe(false);
    expect(request.customsIncluded).toBeNull();
    expect(request.customsOrigin).toBeNull();
    expect(request.location).toBe('Bakı');
  });
});

describe('validateStep2 by-order price', () => {
  const vehicle: Partial<ListingFormState> = { ...orderSpecs };

  it('a by-order listing needs no city', () => {
    expect(validateStep2(readyPriceForm({ ...vehicle, availableByOrder: true, location: '' }))).not.toContain('location');
    expect(validateStep2(readyPriceForm({ ...vehicle, availableByOrder: false, location: '' }))).toContain('location');
  });
});

describe('classifyCascadePatch', () => {
  it('is a pick when a tracked field is set to a real value', () => {
    expect(classifyCascadePatch({ color: 'Ağ' })).toBe('pick');
    expect(classifyCascadePatch({ fuelTypeId: 'petrol' })).toBe('pick');
  });

  it('is a clear when a tracked field is reset to empty and nothing else picks up', () => {
    expect(classifyCascadePatch({ color: '' })).toBe('clear');
    expect(classifyCascadePatch({ fuelTypeId: '', fuelType: '' })).toBe('clear');
  });

  it(
    'is a pick when a real pick and its own downstream reset ride in the same ' +
      'patch — every SelectedChip onClear and cascade picker clears fields ' +
      'this way, so a pick must win even though other tracked keys in the ' +
      'same call are being set to empty',
    () => {
      expect(
        classifyCascadePatch({
          fuelTypeId: 'diesel',
          fuelType: 'DIESEL',
          drivetrainId: '',
          drivetrain: '',
          transmissionId: '',
          modificationId: '',
          transmission: '',
          engineSize: '',
          horsepower: '',
          color: '',
        }),
      ).toBe('pick');
    },
  );

  it(
    'is a clear when every tracked field in the patch (a whole-field clear ' +
      'plus its resetVehicleCascadeFields() downstream reset) is empty',
    () => {
      expect(
        classifyCascadePatch({
          bodyType: '',
          bodyTypeId: '',
          generationId: '',
          generationName: '',
          color: '',
          marketId: '',
          marketName: '',
          extras: [],
          ...resetVehicleCascadeFields(),
        }),
      ).toBe('clear');
    },
  );

  it('is null when the patch touches no cascade-relevant field', () => {
    expect(classifyCascadePatch({ price: '25000', mileage: '12000' })).toBeNull();
  });
});

describe('validateListingEdit (the vehicle is read-only on the edit page)', () => {
  const stored = readyPriceForm({
    make: 'Kia', model: 'Rio', year: '2023', bodyType: 'Sedan', color: 'Ağ',
    fuelType: 'GASOLINE', transmission: 'AUTOMATIC',
    imageUrls: ['a', 'b', 'c'],
  });

  it('asks nothing of the locked vehicle answers — generation, drivetrain, modification, market', () => {
    expect(validateListingEdit(stored, true, { hasMods: true, hasMarkets: true })).toEqual([]);
  });

  it('the create form would have blocked the same listing on exactly those', () => {
    expect(validateStep1(stored, true, { hasMods: true, hasMarkets: true }))
      .toEqual(['generation', 'drivetrain', 'modification', 'market']);
  });

  it('keeps every check on what the page does show', () => {
    const errors = validateListingEdit(
      { ...stored, color: '', price: '', contactPhone: '', imageUrls: [] },
      true,
      { hasMods: true, hasMarkets: true },
    );
    expect(errors).toEqual(expect.arrayContaining(['color', 'price', 'contactPhone', 'photos']));
    expect(errors).not.toContain('market');
  });
});

/**
 * An edit save sends back what the listing has (the server replaces the listing's fields and media
 * with the request). Site and admin edit through this same path since 2026-11-25.
 */
describe('editing a saved listing re-sends what it has (listingToForm → formToRequest)', () => {
  const saved = {
    id: 7, make: 'Kia', model: 'K5', year: 2021, status: 'ACTIVE', condition: 'USED',
    bodyType: 'Sedan', generationId: null, modificationId: null, marketId: null, drivetrain: null,
    extraCodes: ['abs', 'cruise'], color: 'Ağ', price: 20000, priceCurrency: 'AZN', mileage: 1000,
    mileageUnit: 'km', fuelType: 'ELECTRIC', transmission: 'AUTOMATIC', engineSize: null, horsepower: null,
    batteryCapacity: 77, doors: 4, seats: 5, location: 'Bakı', description: '', hasHit: false,
    painted: false, forParts: false, contactName: 'Test Salon', contactPhone: '+994501112233',
    contactEmail: null, isOfficial: false, hasShowroom: true, vinVerified: false, availableByOrder: true,
    customsOrigin: 'FREE_TRADE', creditAvailable: true, creditRate: 12, barterPossible: false,
    media: [
      ...[0, 1, 2].map((i) => ({ id: i, url: `https://cdn/p${i}.jpg`, mediaType: 'IMAGE', displayOrder: i })),
      { id: 9, url: 'https://cdn/v.mp4', mediaType: 'VIDEO', displayOrder: 3 },
    ],
  } as unknown as Car;

  // INV-018 — kept from the admin form's own test when that form was replaced by this one
  it("an edit re-sends the owner's video — before 2026-10-31 the admin save dropped it", () => {
    expect(formToRequest(listingToForm(saved)).videoUrl).toBe('https://cdn/v.mp4');
  });

  it('a removed video is sent as none', () => {
    expect(formToRequest({ ...listingToForm(saved), videoUrl: '' }).videoUrl).toBeUndefined();
  });

  // the old admin form read the admin endpoint, which has no extras/battery/origin, and erased them
  it('extras, battery capacity and customs origin are kept on an edit', () => {
    const request = formToRequest(listingToForm(saved));
    expect(request.extras).toEqual(['abs', 'cruise']);
    expect(request.batteryCapacity).toBe(77);
    expect(request.customsOrigin).toBe('FREE_TRADE');
  });

  it('the credit rate is sent while credit is on, and not once it is off', () => {
    expect(formToRequest(listingToForm(saved)).creditRate).toBe(12);
    expect(formToRequest({ ...listingToForm(saved), creditAvailable: false }).creditRate).toBeUndefined();
  });

  it('a new listing from the site sends no credit rate (the site never offers one)', () => {
    expect(formToRequest({ ...EMPTY_FORM, creditAvailable: true }).creditRate).toBeUndefined();
  });
});
