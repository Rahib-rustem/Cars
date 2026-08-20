import type { TranslationKey } from './translations/az';

type Translate = (key: TranslationKey, replacements?: Record<string, string>) => string;

/**
 * The backend persists canonical Azerbaijani seller-facing moderation reasons.
 * Translate the finite AI-generated set at the presentation boundary. Free-form
 * messages written by an administrator are intentionally returned unchanged.
 */
export function localizeModerationReason(reason: string, t: Translate): string {
  const normalized = reason.trim().toLocaleLowerCase('az');

  if (
    normalized === 'tələblərə uyğun olmayan kontent paylaşımı' ||
    normalized === 'tələblərə uyğun olmayan kontent paylaşımı.'
  ) {
    return t('moderation.reason.noncompliant');
  }

  if (
    normalized.includes('şəkil və ya video elanda göstərilən marka/modellə uyğun gəlmir')
  ) {
    return t('moderation.reason.brandMismatch');
  }

  if (
    normalized.includes('digər saytların loqosu') ||
    normalized.includes('su nişanı olmamalıdır')
  ) {
    return t('moderation.reason.watermarkedMedia');
  }

  if (
    normalized === 'elan qaydalara uyğun deyil' ||
    normalized === 'elan qaydalara uyğun deyil.'
  ) {
    return t('moderation.reason.generic');
  }

  return reason;
}
