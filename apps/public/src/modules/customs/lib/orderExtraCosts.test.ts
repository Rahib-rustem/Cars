import { describe, expect, it } from 'vitest';
import { orderPriceBreakdown, orderTotalAzn } from './orderExtraCosts';

type Input = Parameters<typeof orderPriceBreakdown>[0];

// 2026-11-04: the price is the delivered-to-Baku price, customs is the system's estimate, 1 $ = 1.70 ₼.
const car: Input = { availableByOrder: true, price: 27000, priceCurrency: 'USD', customsDutyEstimate: 11000 };

describe('orderPriceBreakdown', () => {
  it('the price is Bakı təhvili, customs is the estimate, total = both (source: 45 900 + 11 000 = 56 900 ₼)', () => {
    const b = orderPriceBreakdown(car);
    expect(b.kind).toBe('order');
    if (b.kind !== 'order') return;
    expect(b.delivery).toEqual({ amount: 27000, currency: 'USD', azn: 45900 });
    expect(b.customsAzn).toBe(11000);
    expect(b.totalAzn).toBe(56900);
  });

  it('an AZN price needs no conversion', () => {
    const b = orderPriceBreakdown({ ...car, price: 20700, priceCurrency: 'AZN', customsDutyEstimate: 10553 });
    expect(b.kind === 'order' && b.totalAzn).toBe(31253);
  });

  it('customs still being calculated: no total yet', () => {
    const b = orderPriceBreakdown({ ...car, customsDutyEstimate: null });
    expect(b.kind === 'order' && b.customsAzn).toBeNull();
    expect(b.kind === 'order' && b.totalAzn).toBeNull();
  });

  it('in-stock listings carry nothing, whatever stale data says', () => {
    expect(orderPriceBreakdown({ ...car, availableByOrder: false }).kind).toBe('none');
  });
});

describe('orderTotalAzn — the by-order headline', () => {
  it('price + customs', () => {
    expect(orderTotalAzn(car)).toBe(56900);
  });

  it('customs pending or in stock: none — the headline stays the price', () => {
    expect(orderTotalAzn({ ...car, customsDutyEstimate: null })).toBeNull();
    expect(orderTotalAzn({ ...car, availableByOrder: false })).toBeNull();
  });
});
