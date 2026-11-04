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

  it('stacks foreign below manat without ≈ for in-stock USD listings', () => {
    expect(
      buildListingCardPriceRow({
        price: 42700,
        priceCurrency: 'USD',
        approxAzn,
      }),
    ).toEqual({
      foreignAmount: '42.700',
      foreignCurrency: 'USD',
      primaryLabel: '72.590 ₼',
      isApprox: false,
      foreignIsApprox: false,
    });
  });

  it('shows a single AZN price when not foreign', () => {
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
      foreignIsApprox: false,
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
      foreignIsApprox: false,
    });
  });

  it('formats 300.000 EUR with manat on top and no ≈ when not by-order', () => {
    expect(
      buildListingCardPriceRow({
        price: 300000,
        priceCurrency: 'EUR',
        approxAzn,
      }),
    ).toEqual({
      foreignAmount: '300.000',
      foreignCurrency: 'EUR',
      primaryLabel: '555.000 ₼',
      isApprox: false,
      foreignIsApprox: false,
    });
  });

  it('marks both lines approximate for by-order foreign listings', () => {
    expect(
      buildListingCardPriceRow({
        price: 95000,
        priceCurrency: 'USD',
        availableByOrder: true,
        approxAzn,
      }),
    ).toEqual({
      foreignAmount: '95.000',
      foreignCurrency: 'USD',
      primaryLabel: '≈ 161.500 ₼',
      isApprox: true,
      foreignIsApprox: true,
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
      foreignIsApprox: false,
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
      foreignIsApprox: false,
    });
  });

  it('Sifarişlə without customs: the headline is the ≈ estimated total, like the source', () => {
    expect(
      buildListingCardPriceRow({
        price: 12800,
        priceCurrency: 'USD',
        availableByOrder: true,
        orderTotalAzn: 29092,
        approxAzn,
      }),
    ).toEqual({
      foreignAmount: null,
      foreignCurrency: null,
      primaryLabel: '≈ 29.092 ₼',
      isApprox: true,
      foreignIsApprox: false,
    });
  });

  it('ignores an order total on in-stock listings and when by-order is switched off', () => {
    const inStock = buildListingCardPriceRow({ price: 25000, priceCurrency: 'AZN', orderTotalAzn: 30000, approxAzn });
    expect(inStock?.primaryLabel).toBe('25.000 ₼');
    const off = buildListingCardPriceRow({
      price: 25000,
      priceCurrency: 'AZN',
      availableByOrder: true,
      orderListingsEnabled: false,
      orderTotalAzn: 30000,
      approxAzn,
    });
    expect(off?.primaryLabel).toBe('25.000 ₼');
  });
});
