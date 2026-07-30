'use client';

import Link from 'next/link';
import { Button } from '@/design-system';
import { useI18n } from '@/shared/contexts/I18nContext';
import { localizeHref } from '@/shared/i18n/localizeHref';
import { StaticPageShell } from '../components/StaticPageShell';

export function NotFoundView() {
  const { t, locale } = useI18n();

  const secondaryLinks = [
    { href: localizeHref(locale, '/komek/tez-tez-verilen-suallar'), label: t('footer.faq') },
    { href: localizeHref(locale, '/elaqe'), label: t('footer.contact') },
  ];

  return (
    <StaticPageShell
      hideSupport
      title={t('page.notFound.title')}
      subtitle={t('page.notFound.subtitle')}
      breadcrumbs={[
        { label: t('nav.home'), href: localizeHref(locale, '/') },
        { label: t('page.notFound.title') },
      ]}
    >
      <div className="rounded-xl border border-gray-100 bg-white p-8 text-center">
        <p className="text-6xl font-bold text-gray-200">404</p>

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Button asChild>
            <Link href={localizeHref(locale, '/')}>{t('nav.home')}</Link>
          </Button>
          {secondaryLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="inline-flex items-center rounded-xl border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              {link.label}
            </Link>
          ))}
        </div>
      </div>
    </StaticPageShell>
  );
}
