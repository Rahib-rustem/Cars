import { describe, expect, it } from 'vitest';
import { convertUsdToAzn, formatPrice, isUsdPrice, USD_AZN_RATE } from './index';

describe('USD listing manat equivalent', () => {
  it('converts at the official 1.70 peg', () => {
    expect(USD_AZN_RATE).toBe(1.7);
    expect(convertUsdToAzn(42700)).toBe(72590);
    expect(convertUsdToAzn(49500)).toBe(84150);
  });

  it('treats only USD as a convertible posted currency', () => {
    expect(isUsdPrice('USD')).toBe(true);
    expect(isUsdPrice('usd')).toBe(true);
    expect(isUsdPrice('AZN')).toBe(false);
    expect(isUsdPrice(null)).toBe(false);
  });

  it('formats the converted amount with the same grouping as other prices', () => {
    expect(formatPrice(convertUsdToAzn(42700), 'AZN')).toBe('72\u00A0590 AZN');
  });
});
