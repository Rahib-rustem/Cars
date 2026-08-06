import type { TranslationDictionary, TranslationKey } from './translations/az';

export type Locale = 'az' | 'en' | 'ru';
export const DEFAULT_LOCALE: Locale = 'az';
export const SUPPORTED_LOCALES: Locale[] = ['az', 'en', 'ru'];

export type { TranslationDictionary, TranslationKey };

/** Bind a t() function to a single locale dictionary (no multi-locale bundle). */
export function createT(dict: TranslationDictionary) {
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

/** Dynamic import — only the requested locale enters the client chunk graph. */
export async function loadLocaleDictionary(locale: Locale): Promise<TranslationDictionary> {
  switch (locale) {
    case 'en':
      return (await import('./translations/en')).default;
    case 'ru':
      return (await import('./translations/ru')).default;
    default:
      return (await import('./translations/az')).default;
  }
}
