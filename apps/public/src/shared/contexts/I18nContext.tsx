'use client';

import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { setCookie } from '@cars/shared';
import {
  createT,
  DEFAULT_LOCALE,
  loadLocaleDictionary,
  SUPPORTED_LOCALES,
  type Locale,
  type TranslationDictionary,
  type TranslationKey,
} from '@cars/shared/i18n/runtime';

interface I18nContextValue {
  locale: Locale;
  t: (key: TranslationKey, replacements?: Record<string, string>) => string;
  setLocale: (locale: Locale) => void;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({
  children,
  initialLocale = DEFAULT_LOCALE,
  initialDictionary,
}: {
  children: React.ReactNode;
  initialLocale?: Locale;
  /** Server-loaded active locale only — keeps other locales out of the first JS graph. */
  initialDictionary: TranslationDictionary;
}) {
  const [locale, setLocaleState] = useState<Locale>(
    SUPPORTED_LOCALES.includes(initialLocale) ? initialLocale : DEFAULT_LOCALE,
  );
  const [dictionary, setDictionary] = useState<TranslationDictionary>(initialDictionary);

  const setLocale = useCallback((newLocale: Locale) => {
    if (!SUPPORTED_LOCALES.includes(newLocale)) return;
    setLocaleState(newLocale);
    setCookie('locale', newLocale);
    void loadLocaleDictionary(newLocale).then(setDictionary);
    if (typeof document !== 'undefined') {
      document.documentElement.lang = newLocale;
    }
  }, []);

  const t = useMemo(() => createT(dictionary), [dictionary]);

  const value = useMemo(
    () => ({ locale, t, setLocale }),
    [locale, t, setLocale],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside I18nProvider');
  return ctx;
}
