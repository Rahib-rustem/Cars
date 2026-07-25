import { BUSINESS_DOCUMENT_MEDIA, LISTING_MEDIA } from './constants';

export interface MediaValidationResult {
  ok: boolean;
  error?: 'type' | 'size';
}

export function validateImageFile(file: File): MediaValidationResult {
  if (!LISTING_MEDIA.imageTypes.includes(file.type as (typeof LISTING_MEDIA.imageTypes)[number])) {
    return { ok: false, error: 'type' };
  }
  if (file.size > LISTING_MEDIA.maxImageBytes) {
    return { ok: false, error: 'size' };
  }
  return { ok: true };
}

export function validateVideoFile(file: File): MediaValidationResult {
  if (!LISTING_MEDIA.videoTypes.includes(file.type as (typeof LISTING_MEDIA.videoTypes)[number])) {
    return { ok: false, error: 'type' };
  }
  if (file.size > LISTING_MEDIA.maxVideoBytes) {
    return { ok: false, error: 'size' };
  }
  return { ok: true };
}

export function validateBusinessDocumentFile(file: File): MediaValidationResult {
  if (!BUSINESS_DOCUMENT_MEDIA.types.includes(file.type as (typeof BUSINESS_DOCUMENT_MEDIA.types)[number])) {
    return { ok: false, error: 'type' };
  }
  if (file.size > BUSINESS_DOCUMENT_MEDIA.maxBytes) {
    return { ok: false, error: 'size' };
  }
  return { ok: true };
}
