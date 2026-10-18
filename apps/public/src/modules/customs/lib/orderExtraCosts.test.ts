import { describe, expect, it } from 'vitest';
import { orderExtraCosts } from './orderExtraCosts';

type Input = Parameters<typeof orderExtraCosts>[0];

const base: Input = {
  availableByOrder: true,
  price: 45000,
  priceCurrency: 'AZN',
  customsShown: true,
  customsDutyEstimate: 7478.8,
  transportIncluded: false,
};

describe('orderExtraCosts', () => {
  it('switch on: customs on top of the price, total = price + customs', () => {
    const costs = orderExtraCosts(base);
    expect(costs.shown).toBe(true);
    expect(costs.customsAzn).toBe(7478.8);
    expect(costs.totalAzn).toBeCloseTo(52478.8);
    expect(costs.transportIncluded).toBe(false);
  });

  it('carries the "shipping included" switch', () => {
    expect(orderExtraCosts({ ...base, transportIncluded: true }).transportIncluded).toBe(true);
  });

  it('converts a foreign price to AZN before adding customs', () => {
    expect(orderExtraCosts({ ...base, price: 20000, priceCurrency: 'USD' }).totalAzn).toBeCloseTo(34000 + 7478.8);
  });

  it('costs switch off (or legacy null): nothing on top, shipping flag ignored', () => {
    for (const customsShown of [false, null, undefined]) {
      const costs = orderExtraCosts({ ...base, customsShown, transportIncluded: true });
      expect(costs.shown).toBe(false);
      expect(costs.customsAzn).toBeNull();
      expect(costs.transportIncluded).toBe(false);
      expect(costs.totalAzn).toBeNull();
    }
  });

  it('in-stock listings never carry extra costs, whatever stale data says', () => {
    const costs = orderExtraCosts({ ...base, availableByOrder: false, transportIncluded: true });
    expect(costs.shown).toBe(false);
    expect(costs.totalAzn).toBeNull();
  });

  it('holds back the total while the customs estimate is still missing', () => {
    const costs = orderExtraCosts({ ...base, customsDutyEstimate: null });
    expect(costs.customsPending).toBe(true);
    expect(costs.totalAzn).toBeNull();
  });
});
