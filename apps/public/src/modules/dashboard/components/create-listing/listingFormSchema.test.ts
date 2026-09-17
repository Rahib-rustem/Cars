import { describe, expect, it } from 'vitest';
import {
  classifyCascadePatch,
  EMPTY_FORM,
  formToRequest,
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

describe('validateStep2 customs', () => {
  it('does not require customs for an in-stock listing', () => {
    expect(validateStep2(readyPriceForm())).not.toContain('customs');
  });

  it('requires a customs answer when Sifarişlə is ticked', () => {
    expect(
      validateStep2(readyPriceForm({ availableByOrder: true, customsIncluded: null })),
    ).toContain('customs');
  });

  it('accepts both included and not-included answers', () => {
    expect(
      validateStep2(readyPriceForm({ availableByOrder: true, customsIncluded: true })),
    ).not.toContain('customs');
    expect(
      validateStep2(readyPriceForm({ availableByOrder: true, customsIncluded: false })),
    ).not.toContain('customs');
  });
});

describe('formToRequest customs', () => {
  it('sends the chosen customs flag on a by-order listing', () => {
    const request = formToRequest(
      readyPriceForm({
        make: 'Hyundai',
        model: 'Tucson',
        year: '2024',
        fuelType: 'GASOLINE',
        transmission: 'AUTOMATIC',
        availableByOrder: true,
        customsIncluded: false,
      }),
    );
    expect(request.availableByOrder).toBe(true);
    expect(request.customsIncluded).toBe(false);
  });

  it('clears customs for an in-stock listing even if a leftover answer is present', () => {
    const request = formToRequest(
      readyPriceForm({
        make: 'Hyundai',
        model: 'Tucson',
        year: '2024',
        fuelType: 'GASOLINE',
        transmission: 'AUTOMATIC',
        availableByOrder: false,
        customsIncluded: true,
      }),
    );
    expect(request.availableByOrder).toBe(false);
    expect(request.customsIncluded).toBeNull();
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
