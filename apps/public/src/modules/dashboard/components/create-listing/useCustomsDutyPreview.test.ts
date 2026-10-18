import { describe, expect, it, vi } from 'vitest';
import { customsPreviewRequest } from './useCustomsDutyPreview';

vi.mock('@/shared/libs/api', () => ({
  apiClient: { get: vi.fn(), post: vi.fn() },
}));


type Fields = Parameters<typeof customsPreviewRequest>[0];

const filled: Fields = {
  availableByOrder: true,
  fuelType: 'GASOLINE',
  engineSize: '2.0',
  year: '2020',
  price: '20000',
  priceCurrency: 'USD',
};

describe('customsPreviewRequest', () => {
  it('converts the wizard litres field to cc, same as submit', () => {
    expect(customsPreviewRequest(filled)).toEqual({
      fuelType: 'GASOLINE',
      engineSize: 2000,
      year: 2020,
      price: 20000,
      priceCurrency: 'USD',
      origin: null,
    });
    expect(customsPreviewRequest({ ...filled, engineSize: '1.6' })?.engineSize).toBe(1600);
    expect(customsPreviewRequest({ ...filled, customsOrigin: 'FREE_TRADE' })?.origin).toBe('FREE_TRADE');
  });

  it('waits until fuel, year, price and engine are filled', () => {
    expect(customsPreviewRequest({ ...filled, fuelType: '' })).toBeNull();
    expect(customsPreviewRequest({ ...filled, year: '' })).toBeNull();
    expect(customsPreviewRequest({ ...filled, price: '' })).toBeNull();
    expect(customsPreviewRequest({ ...filled, price: '0' })).toBeNull();
    expect(customsPreviewRequest({ ...filled, engineSize: '' })).toBeNull();
  });

  it('lets an electric car through without an engine size', () => {
    expect(customsPreviewRequest({ ...filled, fuelType: 'ELECTRIC', engineSize: '' })).toEqual({
      fuelType: 'ELECTRIC',
      engineSize: null,
      year: 2020,
      price: 20000,
      priceCurrency: 'USD',
      origin: null,
    });
  });
});
