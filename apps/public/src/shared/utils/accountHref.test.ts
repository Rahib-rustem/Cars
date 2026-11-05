import { describe, expect, it } from 'vitest';
import { accountHref } from './accountHref';

describe('accountHref', () => {
  it('only dealers get the dashboard (its guard and API are DEALER-only)', () => {
    expect(accountHref('DEALER')).toBe('/dashboard');
    expect(accountHref('ADMIN')).toBe('/account');
    expect(accountHref('BUYER')).toBe('/account');
    expect(accountHref(undefined)).toBe('/account');
  });
});
