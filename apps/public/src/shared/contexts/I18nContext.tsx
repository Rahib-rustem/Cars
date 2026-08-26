'use client';

import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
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
import {
  isPublicLocalePath,
  replaceLocaleInPath,
  stripLocalePrefix,
} from '@cars/shared/seo/localeUrl';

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
  initialDictionary: TranslationDictionary;
}) {
  const router = useRouter();
  const pathname = usePathname() || '/';
  const [locale, setLocaleState] = useState<Locale>(
    SUPPORTED_LOCALES.includes(initialLocale) ? initialLocale : DEFAULT_LOCALE,
  );
  const [dictionary, setDictionary] = useState<TranslationDictionary>(initialDictionary);

  const setLocale = useCallback(
    (newLocale: Locale) => {
      if (!SUPPORTED_LOCALES.includes(newLocale)) return;
      setLocaleState(newLocale);
      setCookie('locale', newLocale);
      void loadLocaleDictionary(newLocale).then(setDictionary);
      if (typeof document !== 'undefined') {
        document.documentElement.lang = newLocale;
      }

      const { path } = stripLocalePrefix(pathname);
      // Public SEO URLs: AZ unprefixed; en/ru prefix on concrete paths. Private: cookie only.
      if (isPublicLocalePath(path)) {
        const search = typeof window !== 'undefined' ? window.location.search : '';
        const next = replaceLocaleInPath(pathname, newLocale, search);
        const current = `${pathname}${search}`;
        if (next !== current) {
          router.replace(next);
        } else {
          router.refresh();
        }
      }
    },
    [pathname, router],
  );

  const t = useMemo(() => createT(dictionary, locale), [dictionary, locale]);

  const value = useMemo(() => ({ locale, t, setLocale }), [locale, t, setLocale]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside I18nProvider');
  return ctx;
}
