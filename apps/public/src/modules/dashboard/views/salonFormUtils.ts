import type { TranslationKey } from '@cars/shared/i18n';
import { isValidOptionalEmail } from '@/modules/dashboard/components/create-listing/listingFormSchema';

export const TAGLINE_MAX = 80;

export type FormState = {
  companyName: string;
  description: string;
  tagline: string;
  logoUrl: string;
  coverPhotoUrls: string[];
  website: string;
  address: string;
  addresses: string[];
  city: string;
  phone: string;
  email: string;
  whatsapp: string;
  workingHours: string;
  businessRegNo: string;
  taxId: string;
  documents: string[];
  offersFinancing: boolean;
  offersTradeIn: boolean;
  offersWarranty: boolean;
  offersTestDrive: boolean;
};

/**
 * A cleared optional field is sent as "" — the server reads "" as "remove it" and a missing
 * field as "keep the saved value". Before 2026-11-14 a cleared field was sent as undefined, so
 * a website, e-mail, WhatsApp, salon phone, city, hours, description or logo, once saved,
 * could never be removed (only the tagline could).
 */
export function toPayload(form: FormState) {
  const covers = form.coverPhotoUrls.filter(Boolean);
  const addresses = form.addresses.filter(Boolean);
  return {
    companyName: form.companyName.trim() || undefined,
    description: form.description.trim(),
    tagline: form.tagline.trim(),
    logoUrl: form.logoUrl,
    coverPhotoUrl: covers[0] || undefined,
    coverPhotoUrls: covers,
    website: form.website.trim(),
    address: addresses[0] || undefined,
    addresses,
    city: form.city.trim(),
    phone: form.phone.trim(),
    email: form.email.trim(),
    whatsapp: form.whatsapp.trim(),
    workingHours: form.workingHours.trim(),
    businessRegNo: form.businessRegNo.trim(),
    taxId: form.taxId.trim(),
    documents: form.documents,
    offersFinancing: form.offersFinancing,
    offersTradeIn: form.offersTradeIn,
    offersWarranty: form.offersWarranty,
    offersTestDrive: form.offersTestDrive,
  };
}

/** Only the company name is required to save/submit a profile — logo, cover, address, hours
 *  and description are all optional and fall back gracefully (car glyph / name text) on every
 *  public surface, so they must never block "Təsdiqə göndər" (product decision, 2026-09-04).
 *  Email is optional but must be valid if present. The `hasPendingLogo`/`hasPendingCover`
 *  params are kept for callers still passing them; they no longer affect the result. */
export function validateSalonFields(
  form: FormState,
  hasPendingLogo = false,
  hasPendingCover = false,
): Partial<Record<keyof FormState, TranslationKey>> {
  void hasPendingLogo;
  void hasPendingCover;
  const errors: Partial<Record<keyof FormState, TranslationKey>> = {};
  if (!form.companyName.trim()) errors.companyName = 'error.salon.company_required';
  if (form.tagline.trim().length > TAGLINE_MAX) errors.tagline = 'error.salon.tagline_too_long';
  if (!isValidOptionalEmail(form.email)) errors.email = 'error.salon.email_invalid';
  return errors;
}

export interface MissingRequiredField {
  field: keyof FormState;
  message: TranslationKey;
}

export function firstMissingRequiredField(
  form: FormState,
  hasPendingLogo = false,
  hasPendingCover = false,
): MissingRequiredField | null {
  void hasPendingLogo;
  void hasPendingCover;
  if (!form.companyName.trim()) return { field: 'companyName', message: 'error.salon.company_required' };
  if (form.tagline.trim().length > TAGLINE_MAX) return { field: 'tagline', message: 'error.salon.tagline_too_long' };
  if (!isValidOptionalEmail(form.email)) return { field: 'email', message: 'error.salon.email_invalid' };
  return null;
}
