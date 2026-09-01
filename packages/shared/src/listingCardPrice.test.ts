import { describe, expect, it } from 'vitest';
import {
  buildListingCardPriceRow,
  listingCardCurrencySymbol,
} from './index';

describe('listingCardCurrencySymbol', () => {
  it('maps ISO codes to compact glyphs', () => {
    expect(listingCardCurrencySymbol('USD')).toBe('$');
    expect(listingCardCurrencySymbol('EUR')).toBe('€');
    expect(listingCardCurrencySymbol('AZN')).toBe('₼');
  });
});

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
      foreignAmount: '42.700',
      foreignCurrency: 'USD',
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
      foreignAmount: null,
      foreignCurrency: null,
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
      foreignAmount: null,
      foreignCurrency: null,
      primaryLabel: '≈ 80.800 ₼',
      isApprox: true,
    });
  });

  it('formats 300.000 EUR with manat equivalent', () => {
    expect(
      buildListingCardPriceRow({
        price: 300000,
        priceCurrency: 'EUR',
        approxAzn,
      }),
    ).toEqual({
      foreignAmount: '300.000',
      foreignCurrency: 'EUR',
      primaryLabel: '≈ 555.000 ₼',
      isApprox: true,
    });
  });

  it('omits ≈ on by-order AZN when order listings are disabled', () => {
    expect(
      buildListingCardPriceRow({
        price: 80800,
        priceCurrency: 'AZN',
        availableByOrder: true,
        orderListingsEnabled: false,
        approxAzn,
      }),
    ).toEqual({
      foreignAmount: null,
      foreignCurrency: null,
      primaryLabel: '80.800 ₼',
      isApprox: false,
    });
  });

  it('returns on-request label when price is null', () => {
    expect(
      buildListingCardPriceRow({
        price: null,
        approxAzn,
        onRequestLabel: 'Price on request',
      }),
    ).toEqual({
      foreignAmount: null,
      foreignCurrency: null,
      primaryLabel: 'Price on request',
      isApprox: false,
    });
  });
});
