import { describe, expect, it } from 'vitest';
import {
  classifyCascadePatch,
  EMPTY_FORM,
  formToRequest,
  orderListingMissingFields,
  resetVehicleCascadeFields,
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

  it('requires an origin only when customs is NOT in the price — the estimate is shown only then', () => {
    const base = readyPriceForm({ availableByOrder: true, ...orderSpecs });
    expect(validateStep2({ ...base, customsIncluded: true, customsOrigin: '' })).not.toContain('customsOrigin');
    expect(validateStep2({ ...base, customsIncluded: false, customsOrigin: '' })).toContain('customsOrigin');
    expect(validateStep2({ ...base, customsIncluded: false, customsOrigin: 'OTHER' })).not.toContain('customsOrigin');
  });

});

describe('formToRequest by-order price (2026-11-03)', () => {
  const vehicle: Partial<ListingFormState> = {
    make: 'Hyundai',
    model: 'Tucson',
    transmission: 'AUTOMATIC',
    ...orderSpecs,
  };

  it('customs included (the default) sends the delivered price and its currency, no city', () => {
    const request = formToRequest(
      readyPriceForm({ ...vehicle, availableByOrder: true, location: 'Bakı', bakuDeliveryPrice: '12800', bakuDeliveryPriceCurrency: 'USD' }),
    );
    expect(request.availableByOrder).toBe(true);
    expect(request.customsIncluded).toBe(true);
    expect(request.bakuDeliveryPrice).toBe(12800);
    expect(request.bakuDeliveryPriceCurrency).toBe('USD');
    expect(request.location).toBeUndefined();
    expect(request).not.toHaveProperty('transportIncluded');
  });

  it('customs included with no delivered price: nothing sent for it', () => {
    const request = formToRequest(readyPriceForm({ ...vehicle, availableByOrder: true }));
    expect(request.bakuDeliveryPrice).toBeNull();
    expect(request.bakuDeliveryPriceCurrency).toBeNull();
  });

  it('customs NOT included: no delivered price (the price is it), origin sent for the estimate', () => {
    const request = formToRequest(
      readyPriceForm({ ...vehicle, availableByOrder: true, customsIncluded: false, customsOrigin: 'FREE_TRADE', bakuDeliveryPrice: '12800' }),
    );
    expect(request.customsIncluded).toBe(false);
    expect(request.bakuDeliveryPrice).toBeNull();
    expect(request.customsOrigin).toBe('FREE_TRADE');
  });

  it('clears everything on an in-stock listing even with leftover answers, and keeps the city', () => {
    const request = formToRequest(
      readyPriceForm({ ...vehicle, availableByOrder: false, location: 'Bakı', customsOrigin: 'FREE_TRADE', bakuDeliveryPrice: '12800' }),
    );
    expect(request.availableByOrder).toBe(false);
    expect(request.customsIncluded).toBeNull();
    expect(request.customsOrigin).toBeNull();
    expect(request.bakuDeliveryPrice).toBeNull();
    expect(request.location).toBe('Bakı');
  });
});

describe('validateStep2 by-order price', () => {
  const vehicle: Partial<ListingFormState> = { ...orderSpecs };

  it('a by-order listing needs no city', () => {
    expect(validateStep2(readyPriceForm({ ...vehicle, availableByOrder: true, location: '' }))).not.toContain('location');
    expect(validateStep2(readyPriceForm({ ...vehicle, availableByOrder: false, location: '' }))).toContain('location');
  });

  it('a delivered price above the price is refused (12 800 $ ≈ 21 760 ₼ > 20 000 ₼), equal is fine', () => {
    const base = { ...vehicle, availableByOrder: true, price: '20000', priceCurrency: 'AZN' as const, bakuDeliveryPriceCurrency: 'USD' as const };
    expect(validateStep2(readyPriceForm({ ...base, bakuDeliveryPrice: '12800' }))).toContain('bakuDelivery');
    expect(validateStep2(readyPriceForm({ ...base, price: '21760', bakuDeliveryPrice: '12800' }))).not.toContain('bakuDelivery');
    expect(validateStep2(readyPriceForm({ ...base, customsIncluded: false, bakuDeliveryPrice: '99999' }))).not.toContain('bakuDelivery');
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
