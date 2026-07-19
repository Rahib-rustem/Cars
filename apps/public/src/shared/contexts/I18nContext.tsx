'use client';

import React, { createContext, useContext, useState, useCallback } from 'react';
import { getT, type Locale, type TranslationKey, DEFAULT_LOCALE, SUPPORTED_LOCALES } from '@cars/shared/i18n';
import { setCookie } from '@cars/shared';

interface I18nContextValue {
  locale: Locale;
  t: (key: TranslationKey, replacements?: Record<string, string>) => string;
  setLocale: (locale: Locale) => void;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({
  children,
  initialLocale = DEFAULT_LOCALE,
}: {
  children: React.ReactNode;
  initialLocale?: Locale;
}) {
  const [locale, setLocaleState] = useState<Locale>(
    SUPPORTED_LOCALES.includes(initialLocale) ? initialLocale : DEFAULT_LOCALE,
  );

  const setLocale = useCallback((newLocale: Locale) => {
    setLocaleState(newLocale);
    setCookie('locale', newLocale);
  }, []);

  const t = useCallback(
    (key: TranslationKey, replacements?: Record<string, string>) => getT(locale)(key, replacements),
    [locale]
  );

  return (
    <I18nContext.Provider value={{ locale, t, setLocale }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside I18nProvider');
  return ctx;
}
