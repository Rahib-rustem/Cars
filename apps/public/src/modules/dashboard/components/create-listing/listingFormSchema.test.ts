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

  it('requires an origin only once the costs switch is on', () => {
    const base = readyPriceForm({ availableByOrder: true, ...orderSpecs });
    expect(validateStep2({ ...base, costsEnabled: false, customsOrigin: '' })).not.toContain('customsOrigin');
    expect(validateStep2({ ...base, costsEnabled: true, customsOrigin: '' })).toContain('customsOrigin');
    expect(validateStep2({ ...base, costsEnabled: true, customsOrigin: 'OTHER' })).not.toContain('customsOrigin');
  });

});

describe('formToRequest by-order costs', () => {
  const vehicle: Partial<ListingFormState> = {
    make: 'Hyundai',
    model: 'Tucson',
    transmission: 'AUTOMATIC',
    ...orderSpecs,
  };

  it('sends the shown costs on a by-order listing and never the legacy yes/no', () => {
    const request = formToRequest(
      readyPriceForm({
        ...vehicle,
        availableByOrder: true,
        costsEnabled: true,
        customsOrigin: 'FREE_TRADE',
        transportIncluded: true,
      }),
    );
    expect(request.availableByOrder).toBe(true);
    expect(request.customsShown).toBe(true);
    expect(request.customsOrigin).toBe('FREE_TRADE');
    expect(request.transportIncluded).toBe(true);
    expect(request.transportCost).toBeUndefined();
    expect(request.customsIncluded).toBeUndefined();
  });

  it('shipping switch off by default is sent as "not included"', () => {
    const request = formToRequest(
      readyPriceForm({ ...vehicle, availableByOrder: true, costsEnabled: true, customsOrigin: 'OTHER' }),
    );
    expect(request.customsShown).toBe(true);
    expect(request.transportIncluded).toBe(false);
  });

  it('costs switch off: price only — no customs, origin or shipping sent', () => {
    const request = formToRequest(
      readyPriceForm({ ...vehicle, availableByOrder: true, costsEnabled: false, customsOrigin: 'OTHER', transportIncluded: true }),
    );
    expect(request.customsShown).toBe(false);
    expect(request.customsOrigin).toBeNull();
    expect(request.transportIncluded).toBeNull();
  });

  it('clears every cost on an in-stock listing even with leftover answers', () => {
    const request = formToRequest(
      readyPriceForm({ ...vehicle, availableByOrder: false, costsEnabled: true, customsOrigin: 'OTHER', transportIncluded: true }),
    );
    expect(request.availableByOrder).toBe(false);
    expect(request.customsShown).toBeNull();
    expect(request.transportIncluded).toBeNull();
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
