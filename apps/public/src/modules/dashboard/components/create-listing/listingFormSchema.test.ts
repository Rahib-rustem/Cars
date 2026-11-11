import { describe, expect, it } from 'vitest';
import {
  classifyCascadePatch,
  EMPTY_FORM,
  formToRequest,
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
