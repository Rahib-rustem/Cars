import { describe, expect, it } from 'vitest';
import {
  convertEurToAzn,
  convertForeignToAzn,
  convertUsdToAzn,
  EUR_AZN_RATE,
  formatPrice,
  isForeignPrice,
  isUsdPrice,
  USD_AZN_RATE,
} from './index';

describe('Foreign listing manat equivalent', () => {
  it('converts USD at the official 1.70 peg', () => {
    expect(USD_AZN_RATE).toBe(1.7);
    expect(convertUsdToAzn(42700)).toBe(72590);
    expect(convertUsdToAzn(49500)).toBe(84150);
  });

  it('converts EUR at the official 1.85 rate', () => {
    expect(EUR_AZN_RATE).toBe(1.85);
    expect(convertEurToAzn(30000)).toBe(55500);
  });

  it('recognizes USD and EUR as foreign convertible currencies', () => {
    expect(isForeignPrice('USD')).toBe(true);
    expect(isForeignPrice('usd')).toBe(true);
    expect(isForeignPrice('EUR')).toBe(true);
    expect(isForeignPrice('eur')).toBe(true);
    expect(isForeignPrice('AZN')).toBe(false);
    expect(isForeignPrice(null)).toBe(false);
    expect(isUsdPrice('USD')).toBe(true);
    expect(isUsdPrice('AZN')).toBe(false);
  });

  it('formats the converted amount with the same grouping as other prices', () => {
    expect(formatPrice(convertUsdToAzn(42700), 'AZN')).toBe('72\u00A0590 AZN');
    expect(formatPrice(convertForeignToAzn(30000, 'EUR')!, 'AZN')).toBe('55\u00A0500 AZN');
  });
});
