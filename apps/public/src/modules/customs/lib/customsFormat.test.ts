import { describe, expect, it } from 'vitest';
import az from '@cars/shared/i18n/translations/az';
import en from '@cars/shared/i18n/translations/en';
import type { TranslationKey } from '@cars/shared/i18n';
import { customsLineLabel, formatAzn } from './customsFormat';

const NBSP = ' ';

describe('formatAzn', () => {
  it('keeps two decimals so small fees are not rounded away', () => {
    expect(formatAzn(5.4)).toBe('5,40 AZN');
    expect(formatAzn(7478.8)).toBe(`7${NBSP}478,80 AZN`);
    expect(formatAzn(34000)).toBe(`34${NBSP}000,00 AZN`);
  });

  it('handles zero, rounding and negatives', () => {
    expect(formatAzn(0)).toBe('0,00 AZN');
    expect(formatAzn(0.005)).toBe('0,01 AZN');
    expect(formatAzn(1234.567)).toBe(`1${NBSP}234,57 AZN`);
    expect(formatAzn(-12.5)).toBe('-12,50 AZN');
  });

  it('never prints NaN', () => {
    expect(formatAzn(Number.NaN)).toBe('—');
  });
});

describe('customsLineLabel', () => {
  const tAz = (key: TranslationKey) => az[key];
  const tEn = (key: TranslationKey) => en[key];

  it('translates every code the government returned at build time', () => {
    for (const code of ['20', '32', '01', '30', '05', '75', '85', '56', '55', '71']) {
      const label = customsLineLabel({ code, name: 'gov name', value: 1 }, tEn);
      expect(label).not.toBe('gov name');
      expect(label).not.toContain('customs.line');
    }
    expect(customsLineLabel({ code: '32', name: 'ƏDV', value: 1 }, tEn)).toBe('VAT');
    expect(customsLineLabel({ code: '32', name: 'ƏDV', value: 1 }, tAz)).toBe('ƏDV');
  });

  it('falls back to the government label for a code added later', () => {
    expect(customsLineLabel({ code: '99', name: 'Yeni yığım', value: 1 }, tEn)).toBe('Yeni yığım');
  });
});
