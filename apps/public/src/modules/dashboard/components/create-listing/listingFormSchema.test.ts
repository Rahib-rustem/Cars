import { describe, expect, it } from 'vitest';
import { EMPTY_FORM, formToRequest, validateStep2, type ListingFormState } from './listingFormSchema';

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
