import { describe, expect, it } from 'vitest';
import { orderPriceBreakdown, orderTotalAzn } from './orderExtraCosts';

type Input = Parameters<typeof orderPriceBreakdown>[0];

// The source's own listings (2026-11-03) — customs = total − delivered price, 1 $ = 1.70 ₼.
const changan: Input = {
  availableByOrder: true,
  price: 28200,
  priceCurrency: 'AZN',
  customsIncluded: true,
  bakuDeliveryPrice: 12800,
  bakuDeliveryPriceCurrency: 'USD',
  customsDutyEstimate: 5902,
};

describe('orderPriceBreakdown', () => {
  it('customs included + delivered price: customs = price − delivered price (Changan Oshan X5 Plus)', () => {
    const b = orderPriceBreakdown(changan);
    expect(b.kind).toBe('included');
    if (b.kind !== 'included') return;
    expect(b.delivery).toEqual({ amount: 12800, currency: 'USD', azn: 21760 });
    expect(b.customsAzn).toBe(6440);
  });

  it('a USD total converts too (BMW X7: 65 000 $ total, 48 000 $ delivered → 28 900 ₼)', () => {
    const b = orderPriceBreakdown({ ...changan, price: 65000, priceCurrency: 'USD', bakuDeliveryPrice: 48000 });
    expect(b.kind === 'included' && b.customsAzn).toBe(28900);
  });

  it('delivered price equal to the total: customs 0, still shown (the source shows "≈ 0 ₼")', () => {
    const b = orderPriceBreakdown({ ...changan, price: 36000, priceCurrency: 'USD', bakuDeliveryPrice: 36000 });
    expect(b.kind === 'included' && b.customsAzn).toBe(0);
  });

  it('customs included without a delivered price: nothing to break down', () => {
    expect(orderPriceBreakdown({ ...changan, bakuDeliveryPrice: null }).kind).toBe('none');
  });

  it('customs included ignores the server estimate — the dealer\'s own figures win', () => {
    const b = orderPriceBreakdown({ ...changan, customsDutyEstimate: 99999 });
    expect(b.kind === 'included' && b.customsAzn).toBe(6440);
  });

  it('customs NOT included: the price is the delivered price, estimate on top, total = both', () => {
    const b = orderPriceBreakdown({
      ...changan,
      customsIncluded: false,
      price: 12800,
      priceCurrency: 'USD',
      bakuDeliveryPrice: null,
    });
    expect(b.kind).toBe('notIncluded');
    if (b.kind !== 'notIncluded') return;
    expect(b.delivery).toEqual({ amount: 12800, currency: 'USD', azn: 21760 });
    expect(b.customsAzn).toBe(5902);
    expect(b.totalAzn).toBe(27662);
  });

  it('customs NOT included while the estimate is pending: no total yet', () => {
    const b = orderPriceBreakdown({ ...changan, customsIncluded: false, customsDutyEstimate: null });
    expect(b.kind === 'notIncluded' && b.customsAzn).toBeNull();
    expect(b.kind === 'notIncluded' && b.totalAzn).toBeNull();
  });

  it('in-stock listings carry nothing, whatever stale data says', () => {
    expect(orderPriceBreakdown({ ...changan, availableByOrder: false }).kind).toBe('none');
  });
});

describe('orderTotalAzn — the by-order headline', () => {
  const notIncluded = { ...changan, customsIncluded: false, price: 12800, priceCurrency: 'USD' as const, bakuDeliveryPrice: null };

  it('customs not included: delivered price + estimate', () => {
    expect(orderTotalAzn(notIncluded)).toBe(27662);
  });

  it('estimate still pending: none — the headline stays the delivered price', () => {
    expect(orderTotalAzn({ ...notIncluded, customsDutyEstimate: null })).toBeNull();
  });

  it('customs included or in stock: none — the price already is the total', () => {
    expect(orderTotalAzn(changan)).toBeNull();
    expect(orderTotalAzn({ ...notIncluded, availableByOrder: false })).toBeNull();
  });
});
