'use client';

import Link from 'next/link';
import { useI18n } from '@/shared/contexts/I18nContext';

interface FooterLink {
  href: string;
  labelKey:
    | 'footer.about'
    | 'footer.contact'
    | 'footer.faq'
    | 'footer.terms'
    | 'footer.privacy'
    | 'footer.law'
    | 'footer.postingRules'
    | 'footer.orderTips'
    | 'footer.cookies'
    | 'footer.safety'
    | 'footer.dealersHelp'
    | 'nav.cars'
    | 'nav.dealers';
}

/** Info səhifələri — struktur elan-portal praktikasına uyğun, məzmun Cars.az-a məxsus */
const FOOTER_GROUPS: { titleKey: 'footer.company' | 'footer.legal' | 'footer.help' | null; links: FooterLink[] }[] = [
  {
    titleKey: null,
    links: [
      { href: '/cars', labelKey: 'nav.cars' },
      { href: '/dealers', labelKey: 'nav.dealers' },
    ],
  },
  {
    titleKey: 'footer.legal',
    links: [
      { href: '/pages/rules', labelKey: 'footer.postingRules' },
      { href: '/pages/terms-and-conditions', labelKey: 'footer.terms' },
      { href: '/pages/privacy', labelKey: 'footer.privacy' },
      { href: '/legal/cookies', labelKey: 'footer.cookies' },
      { href: '/pages/law', labelKey: 'footer.law' },
    ],
  },
  {
    titleKey: 'footer.help',
    links: [
      { href: '/help/popular_questions', labelKey: 'footer.faq' },
      { href: '/pages/order-recommendations', labelKey: 'footer.orderTips' },
      { href: '/help/safety', labelKey: 'footer.safety' },
      { href: '/help/dealers', labelKey: 'footer.dealersHelp' },
    ],
  },
  {
    titleKey: 'footer.company',
    links: [
      { href: '/about', labelKey: 'footer.about' },
      { href: '/contact', labelKey: 'footer.contact' },
    ],
  },
];

export function Footer() {
  const { t } = useI18n();
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-gray-100 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <Link href="/" className="inline-flex items-center gap-1">
              <span className="text-xl font-bold text-primary-600">Cars</span>
              <span className="text-xl font-bold text-gray-900">.az</span>
            </Link>
            <p className="mt-3 max-w-xs text-sm text-gray-500">{t('footer.tagline')}</p>
            <p className="mt-4 text-sm text-gray-600">
              {t('footer.support')}:{' '}
              <a href="mailto:support@cars.az" className="font-medium hover:text-primary-600">
                support@cars.az
              </a>
            </p>
          </div>

          {FOOTER_GROUPS.map((group, idx) => (
            <div key={group.titleKey ?? `browse-${idx}`}>
              {group.titleKey && (
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">
                  {t(group.titleKey)}
                </p>
              )}
              <ul className={group.titleKey ? 'mt-4 flex flex-col gap-2.5' : 'flex flex-col gap-2.5'}>
                {group.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="text-sm text-gray-600 transition-colors hover:text-primary-600"
                    >
                      {t(link.labelKey)}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-10 border-t border-gray-100 pt-6 text-center text-sm text-gray-400">
          {t('footer.copyright', { year: String(year) })}
        </div>
      </div>
    </footer>
  );
}
