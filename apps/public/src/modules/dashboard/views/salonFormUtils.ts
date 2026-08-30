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

export function toPayload(form: FormState) {
  const covers = form.coverPhotoUrls.filter(Boolean);
  const addresses = form.addresses.filter(Boolean);
  return {
    companyName: form.companyName.trim() || undefined,
    description: form.description.trim() || undefined,
    tagline: form.tagline.trim(),
    logoUrl: form.logoUrl || undefined,
    coverPhotoUrl: covers[0] || undefined,
    coverPhotoUrls: covers,
    website: form.website.trim() || undefined,
    address: addresses[0] || undefined,
    addresses,
    city: form.city.trim() || undefined,
    phone: form.phone.trim() || undefined,
    email: form.email.trim() || undefined,
    whatsapp: form.whatsapp.trim() || undefined,
    workingHours: form.workingHours.trim() || undefined,
    businessRegNo: form.businessRegNo.trim() || undefined,
    taxId: form.taxId.trim() || undefined,
    documents: form.documents,
    offersFinancing: form.offersFinancing,
    offersTradeIn: form.offersTradeIn,
    offersWarranty: form.offersWarranty,
    offersTestDrive: form.offersTestDrive,
  };
}

/** Company name, logo and at least one cover are required. Email is optional but must be valid if present.
 *  Staged (not-yet-uploaded) files count as present — the real upload runs on submit flush. */
export function validateSalonFields(
  form: FormState,
  hasPendingLogo = false,
  hasPendingCover = false,
): Partial<Record<keyof FormState, TranslationKey>> {
  const errors: Partial<Record<keyof FormState, TranslationKey>> = {};
  if (!form.companyName.trim()) errors.companyName = 'error.salon.company_required';
  if (!form.logoUrl.trim() && !hasPendingLogo) errors.logoUrl = 'error.salon.logo_required';
  if (form.coverPhotoUrls.filter(Boolean).length === 0 && !hasPendingCover) {
    errors.coverPhotoUrls = 'error.salon.cover_required';
  }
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
  if (!form.companyName.trim()) return { field: 'companyName', message: 'error.salon.company_required' };
  if (!form.logoUrl.trim() && !hasPendingLogo) return { field: 'logoUrl', message: 'error.salon.logo_required' };
  if (form.coverPhotoUrls.filter(Boolean).length === 0 && !hasPendingCover) {
    return { field: 'coverPhotoUrls', message: 'error.salon.cover_required' };
  }
  if (form.tagline.trim().length > TAGLINE_MAX) return { field: 'tagline', message: 'error.salon.tagline_too_long' };
  if (!isValidOptionalEmail(form.email)) return { field: 'email', message: 'error.salon.email_invalid' };
  return null;
}
