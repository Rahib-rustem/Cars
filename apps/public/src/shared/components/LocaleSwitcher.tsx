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

const TRIGGER_CLASS_BY_VARIANT = {
  // Visual size unchanged, tappable area expanded to ~44px via an invisible
  // pseudo-element — see docs/SEO_TODO.md's mobile tap-target audit.
  light:
    'relative rounded-lg px-2 py-1.5 text-xs font-semibold uppercase text-gray-700 before:absolute before:-inset-y-2 before:inset-x-0 before:content-[\'\'] hover:bg-gray-50',
  // Dark utility-bar context (istifadəçi: "kiçik nav, rəngini fərqli edək (adətən tünd olur)").
  dark:
    'relative rounded-lg px-2 py-1.5 text-xs font-semibold uppercase text-gray-300 before:absolute before:-inset-y-2 before:inset-x-0 before:content-[\'\'] hover:bg-white/10 hover:text-white',
} as const;

/** SEO-safe language switch — AZ unprefixed; en|ru prefix on concrete paths. */
export function LocaleSwitcher({ variant = 'light' }: { variant?: 'light' | 'dark' }) {
  const { locale, setLocale, t } = useI18n();

  return (
    <DropdownMenu
      align="right"
      // Must contain the visible trigger text ("AZ"/"EN"/"RU") — an accessible name that
      // doesn't include the visible label trips Lighthouse's label-content-name-mismatch audit.
      ariaLabel={`${SHORT[locale]} — ${t('nav.language')}`}
      triggerClassName={TRIGGER_CLASS_BY_VARIANT[variant]}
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
