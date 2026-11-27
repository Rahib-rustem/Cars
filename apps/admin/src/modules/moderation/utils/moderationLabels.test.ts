import { describe, expect, it } from 'vitest';
import { priceOutlierSummary } from './moderationLabels';

describe('priceOutlierSummary', () => {
  it('turns the PRICE_OUTLIER json into a readable range line', () => {
    const raw = JSON.stringify({
      kind: 'PRICE_OUTLIER', price: 900, currency: 'AZN', median: 38000,
      lowerBound: 19000, upperBound: 76000, comparables: 12, conditionRelaxed: false,
    });
    const line = priceOutlierSummary(raw)!;
    expect(line).toContain('900');
    expect(line).toMatch(/19[.,\s]?000/);
    expect(line).toMatch(/76[.,\s]?000/);
    expect(line).toMatch(/38[.,\s]?000/);
    expect(line).toContain('12 oxşar elan');
    expect(line).not.toContain('{');
  });

  it('shows a dash for a missing number instead of NaN', () => {
    const line = priceOutlierSummary(JSON.stringify({ kind: 'PRICE_OUTLIER', price: 900, comparables: 5 }))!;
    expect(line).toContain('—');
    expect(line).not.toContain('NaN');
  });

  it('unwraps a payload the backend stored as {"text": …}', () => {
    expect(priceOutlierSummary(JSON.stringify({ text: 'PRICE_OUTLIER: median=38000' }))).toBe('PRICE_OUTLIER: median=38000');
  });

  it('falls back to the raw string when it is not json, and null when empty', () => {
    expect(priceOutlierSummary('PRICE_OUTLIER: median=38000')).toBe('PRICE_OUTLIER: median=38000');
    expect(priceOutlierSummary(null)).toBeNull();
    expect(priceOutlierSummary('')).toBeNull();
  });
});
