import { describe, expect, it } from 'vitest';
import { buildListingCardPriceRow } from './index';

describe('buildListingCardPriceRow', () => {
  const approxAzn = (price: string) => `≈ ${price}`;

  it('puts foreign currency on the left and manat on the right', () => {
    expect(
      buildListingCardPriceRow({
        price: 42700,
        priceCurrency: 'USD',
        approxAzn,
      }),
    ).toEqual({
      foreignLabel: '42.700 USD',
      primaryLabel: '≈ 72.590 ₼',
      isApprox: true,
    });
  });

  it('shows a single AZN price on the right when not foreign', () => {
    expect(
      buildListingCardPriceRow({
        price: 125000,
        priceCurrency: 'AZN',
        approxAzn,
      }),
    ).toEqual({
      foreignLabel: null,
      primaryLabel: '125.000 ₼',
      isApprox: false,
    });
  });

  it('shows approximate manat only for by-order AZN listings', () => {
    expect(
      buildListingCardPriceRow({
        price: 80800,
        priceCurrency: 'AZN',
        availableByOrder: true,
        approxAzn,
      }),
    ).toEqual({
      foreignLabel: null,
      primaryLabel: '≈ 80.800 ₼',
      isApprox: true,
    });
  });
});
