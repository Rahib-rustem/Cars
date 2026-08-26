import type { TranslationDictionary, TranslationKey } from './translations/az';

export type Locale = 'az' | 'en' | 'ru';
export const DEFAULT_LOCALE: Locale = 'az';
export const SUPPORTED_LOCALES: Locale[] = ['az', 'en', 'ru'];

export type { TranslationDictionary, TranslationKey };

export type Translate = (key: TranslationKey, replacements?: Record<string, string>) => string;

/**
 * Builds a t() bound to one dictionary.
 *
 * When a `count` replacement is passed, a `{key}.{cldrCategory}` entry wins over the
 * base key if the dictionary defines it — so RU can say "1 объявление / 2 объявления /
 * 5 объявлений" and EN "1 listing / 3 listings" without an ICU message runtime. Keys
 * without variants are unaffected.
 */
export function createTranslator(dict: TranslationDictionary, locale: Locale): Translate {
  const pluralRules = new Intl.PluralRules(locale);
  const entries = dict as Record<string, string | undefined>;

  return (key, replacements) => {
    let value = entries[key] ?? key;

    const count = replacements?.count;
    if (count !== undefined && count !== '' && Number.isFinite(Number(count))) {
      const variant = entries[`${key}.${pluralRules.select(Number(count))}`];
      if (variant !== undefined) value = variant;
    }

    if (replacements) {
      for (const [k, v] of Object.entries(replacements)) {
        value = value.replaceAll(`{{${k}}}`, v);
      }
    }
    return value;
  };
}

/** Bind a t() function to a single locale dictionary (no multi-locale bundle). */
export function createT(dict: TranslationDictionary, locale: Locale = DEFAULT_LOCALE): Translate {
  return createTranslator(dict, locale);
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
