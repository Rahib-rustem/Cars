import az, { type TranslationDictionary, type TranslationKey } from './translations/az';
import en from './translations/en';
import ru from './translations/ru';
import { createTranslator } from './runtime';
export { localizeModerationReason } from './moderationReason';

export type Locale = 'az' | 'en' | 'ru';
export const DEFAULT_LOCALE: Locale = 'az';
export const SUPPORTED_LOCALES: Locale[] = ['az', 'en', 'ru'];

export type { TranslationKey };

const translations: Record<Locale, TranslationDictionary> = { az, en, ru };

export function getT(locale: Locale = DEFAULT_LOCALE) {
  const resolved = translations[locale] ? locale : DEFAULT_LOCALE;
  return createTranslator(translations[resolved], resolved);
}
