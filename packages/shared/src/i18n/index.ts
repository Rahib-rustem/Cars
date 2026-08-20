import az, { type TranslationDictionary, type TranslationKey } from './translations/az';
import en from './translations/en';
import ru from './translations/ru';
export { localizeModerationReason } from './moderationReason';

export type Locale = 'az' | 'en' | 'ru';
export const DEFAULT_LOCALE: Locale = 'az';
export const SUPPORTED_LOCALES: Locale[] = ['az', 'en', 'ru'];

export type { TranslationKey };

const translations: Record<Locale, TranslationDictionary> = { az, en, ru };

export function getT(locale: Locale = DEFAULT_LOCALE) {
  const dict = translations[locale] ?? translations[DEFAULT_LOCALE];
  return (key: TranslationKey, replacements?: Record<string, string>): string => {
    let value: string = dict[key] ?? key;
    if (replacements) {
      for (const [k, v] of Object.entries(replacements)) {
        value = value.replaceAll(`{{${k}}}`, v);
      }
    }
    return value;
  };
}
