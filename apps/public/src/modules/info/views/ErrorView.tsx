'use client';

import Link from 'next/link';
import { Button } from '@/design-system';
import { useI18n } from '@/shared/contexts/I18nContext';
import { localizeHref } from '@/shared/i18n/localizeHref';
import { StaticPageShell } from '../components/StaticPageShell';

interface ErrorViewProps {
  reset: () => void;
  /** Server-side errors carry a digest that correlates to the server log entry — safe to show. */
  digest?: string;
}

export function ErrorView({ reset, digest }: ErrorViewProps) {
  const { t, locale } = useI18n();

  const links = [
    { href: localizeHref(locale, '/'), label: t('nav.home') },
    { href: localizeHref(locale, '/elaqe'), label: t('footer.contact') },
  ];

  return (
    <StaticPageShell
      hideSupport
      title={t('page.error.title')}
      subtitle={t('page.error.subtitle')}
      breadcrumbs={[
        { label: t('nav.home'), href: localizeHref(locale, '/') },
        { label: t('page.error.title') },
      ]}
    >
      <div className="rounded-xl border border-gray-100 bg-white p-8 text-center">
        <p className="text-6xl font-bold text-gray-200">500</p>

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Button type="button" onClick={reset}>
            {t('action.retry')}
          </Button>
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="inline-flex items-center rounded-xl border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              {link.label}
            </Link>
          ))}
        </div>

        {digest ? (
          <p className="mt-6 text-xs text-gray-400">
            {t('page.error.digest')}: <code className="font-mono">{digest}</code>
          </p>
        ) : null}
      </div>
    </StaticPageShell>
  );
}
