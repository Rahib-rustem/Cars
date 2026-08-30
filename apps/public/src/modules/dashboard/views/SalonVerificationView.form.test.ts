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

describe('salon required media', () => {
  it('requires a logo and at least one cover, unless a file is already staged', () => {
    expect(validateSalonFields(form({ logoUrl: '', coverPhotoUrls: [] }))).toEqual({
      logoUrl: 'error.salon.logo_required',
      coverPhotoUrls: 'error.salon.cover_required',
    });
    expect(validateSalonFields(form({ logoUrl: '', coverPhotoUrls: [] }), true, true)).toEqual({});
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
});
