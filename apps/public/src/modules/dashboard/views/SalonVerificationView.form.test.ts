import { describe, expect, it } from 'vitest';
import {
  TAGLINE_MAX,
  toPayload,
  validateSalonFields,
  type FormState,
} from './salonFormUtils';

function form(overrides: Partial<FormState> = {}): FormState {
  return {
    companyName: 'Nərgiz Motors',
    description: '',
    tagline: '',
    logoUrl: 'https://cdn/logo.png',
    coverPhotoUrls: ['https://cdn/cover.jpg'],
    website: '',
    address: '',
    addresses: [],
    city: '',
    phone: '',
    email: '',
    whatsapp: '',
    workingHours: '',
    businessRegNo: '',
    taxId: '',
    documents: [],
    offersFinancing: false,
    offersTradeIn: false,
    offersWarranty: false,
    offersTestDrive: false,
    ...overrides,
  };
}

describe('salon optional media', () => {
  it('never blocks on a missing logo or cover — they fall back gracefully everywhere', () => {
    expect(validateSalonFields(form({ logoUrl: '', coverPhotoUrls: [] }))).toEqual({});
  });

  it('still requires the company name', () => {
    expect(validateSalonFields(form({ companyName: '' }))).toEqual({
      companyName: 'error.salon.company_required',
    });
  });
});

describe('salon activity tagline', () => {
  it('is optional and never blocks publish', () => {
    expect(validateSalonFields(form())).toEqual({});
    expect(validateSalonFields(form({ tagline: 'Lizing' }))).toEqual({});
  });

  it('rejects a line longer than 80 characters', () => {
    const errors = validateSalonFields(form({ tagline: 'x'.repeat(TAGLINE_MAX + 1) }));
    expect(errors.tagline).toBe('error.salon.tagline_too_long');
  });

  it('always sends a trimmed string so clearing the field wipes the published line', () => {
    expect(toPayload(form({ tagline: '  Lizing  ' })).tagline).toBe('Lizing');
    expect(toPayload(form({ tagline: '   ' })).tagline).toBe('');
  });

  it('sends a cleared optional field as "" so the server removes it (2026-11-14)', () => {
    const payload = toPayload(form({ website: '  ', phone: '', email: '', whatsapp: '', workingHours: '', city: '', description: '', logoUrl: '' }));
    for (const key of ['website', 'phone', 'email', 'whatsapp', 'workingHours', 'city', 'description', 'logoUrl'] as const) {
      expect(payload[key]).toBe('');
    }
  });

  it('keeps a filled field trimmed and never blanks the company name', () => {
    const payload = toPayload(form({ website: ' https://x.az ', companyName: '   ' }));
    expect(payload.website).toBe('https://x.az');
    expect(payload.companyName).toBeUndefined();
  });
});
