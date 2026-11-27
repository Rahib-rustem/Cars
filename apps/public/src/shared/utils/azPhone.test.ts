import { describe, expect, it } from 'vitest';
import { AZ_CONTACT_PHONE_CODES, isAzContactPhone } from './azPhone';

// R7 (real-data e2e, 2026-11-26): the listing contact field took any 9 digits — 011…, 000… included.
describe('isAzContactPhone', () => {
  it.each(['10', '50', '51', '55', '60', '70', '77', '99'])('accepts the mobile code 0%s', (code) => {
    expect(isAzContactPhone(`0${code} 123 45 67`)).toBe(true);
  });

  it.each([
    ['012 345 67 89', 'Baku'],
    ['018 345 67 89', 'Sumqayıt'],
    ['022 256 12 34', 'Ganja region'],
    ['026 123 45 67', 'Shusha region'],
    ['036 545 12 34', 'Nakhchivan'],
  ])('accepts the city line %s (%s)', (raw) => {
    expect(isAzContactPhone(raw)).toBe(true);
  });

  it.each(['011 123 45 67', '000 000 00 00', '088 123 45 67', '040 123 45 67', '027 123 45 67', '030 123 45 67'])(
    'refuses the code that is not issued: %s',
    (raw) => {
      expect(isAzContactPhone(raw)).toBe(false);
    },
  );

  it('reads every spelling of the same number', () => {
    for (const raw of ['+994501234567', '994501234567', '0501234567', '501234567', '+994 50 123 45 67']) {
      expect(isAzContactPhone(raw)).toBe(true);
    }
  });

  it('an incomplete number is not valid', () => {
    expect(isAzContactPhone('050 123 45')).toBe(false);
    expect(isAzContactPhone('')).toBe(false);
  });

  it('keeps the same 18 codes as the backend pattern', () => {
    expect([...AZ_CONTACT_PHONE_CODES].sort()).toEqual(
      ['10', '12', '18', '20', '21', '22', '23', '24', '25', '26', '36', '50', '51', '55', '60', '70', '77', '99'],
    );
  });
});
