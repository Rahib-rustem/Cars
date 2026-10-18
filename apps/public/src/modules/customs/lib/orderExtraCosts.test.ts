import { describe, expect, it } from 'vitest';
import { includedCardKey, includedPhraseKey, orderPriceInfo } from './orderExtraCosts';

type Input = Parameters<typeof orderPriceInfo>[0];

const base: Input = {
  availableByOrder: true,
  price: 45000,
  priceCurrency: 'AZN',
  customsIncluded: false,
  transportIncluded: false,
  customsDutyEstimate: 7478.8,
};

describe('orderPriceInfo', () => {
  it('customs NOT included: estimate on top, total = price + customs', () => {
    const info = orderPriceInfo(base);
    expect(info.customsIncluded).toBe(false);
    expect(info.customsAzn).toBe(7478.8);
    expect(info.totalWithCustomsAzn).toBeCloseTo(52478.8);
  });

  it('customs included: no total — the price already is it', () => {
    const info = orderPriceInfo({ ...base, customsIncluded: true });
    expect(info.customsIncluded).toBe(true);
    expect(info.customsAzn).toBe(7478.8);
    expect(info.totalWithCustomsAzn).toBeNull();
  });

  it('converts a foreign price to AZN before adding customs', () => {
    expect(orderPriceInfo({ ...base, price: 20000, priceCurrency: 'USD' }).totalWithCustomsAzn).toBeCloseTo(41478.8);
  });

  it('pending estimate: no total', () => {
    const info = orderPriceInfo({ ...base, customsDutyEstimate: null });
    expect(info.customsPending).toBe(true);
    expect(info.totalWithCustomsAzn).toBeNull();
  });

  it('in-stock listings carry nothing, whatever stale data says', () => {
    const info = orderPriceInfo({ ...base, availableByOrder: false, customsIncluded: true, transportIncluded: true });
    expect(info.byOrder).toBe(false);
    expect(info.customsIncluded).toBe(false);
    expect(info.transportIncluded).toBe(false);
    expect(info.customsAzn).toBeNull();
  });
});

describe('included phrases', () => {
  it('picks the line for each combination, none when nothing is included', () => {
    expect(includedPhraseKey(true, true)).toBe('customs.price.included.both');
    expect(includedPhraseKey(true, false)).toBe('customs.price.included.customs');
    expect(includedPhraseKey(false, true)).toBe('customs.price.included.transport');
    expect(includedPhraseKey(false, false)).toBeNull();
    expect(includedCardKey(true, true)).toBe('customs.card.included.both');
    expect(includedCardKey(true, false)).toBe('customs.card.included.customs');
    expect(includedCardKey(false, true)).toBe('customs.card.included.transport');
    expect(includedCardKey(false, false)).toBeNull();
  });
});
