'use client';

import { SUPPORTED_LOCALES, type Locale } from '@cars/shared/i18n/runtime';
import { DropdownMenu } from '@cars/ui/overlays';
import { CheckIcon } from '@cars/ui/icons';
import { useI18n } from '@/shared/contexts/I18nContext';

const SHORT: Record<Locale, string> = {
  az: 'AZ',
  en: 'EN',
  ru: 'RU',
};

/** SEO-safe language switch — AZ unprefixed; en|ru prefix on concrete paths. */
export function LocaleSwitcher() {
  const { locale, setLocale, t } = useI18n();

  return (
    <DropdownMenu
      align="right"
      ariaLabel={t('nav.language')}
      triggerClassName="rounded-lg px-2 py-1.5 text-xs font-semibold uppercase text-gray-700 hover:bg-gray-50"
      trigger={<span>{SHORT[locale]}</span>}
      items={SUPPORTED_LOCALES.map((code) => ({
        key: code,
        label: t(`nav.lang.${code}`),
        icon:
          code === locale ? (
            <CheckIcon size={14} className="text-primary-600" />
          ) : (
            <span className="inline-block w-3.5" aria-hidden />
          ),
        onClick: () => {
          if (code !== locale) setLocale(code);
        },
      }))}
    />
  );
}
