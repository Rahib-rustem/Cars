'use client';

import Link from 'next/link';
import { useI18n } from '@/shared/contexts/I18nContext';
import { StaticPageShell } from '../components/StaticPageShell';

export function NotFoundView() {
  const { t } = useI18n();

  const links = [
    { href: '/', label: t('nav.home') },
    { href: '/cars', label: t('nav.cars') },
    { href: '/help/popular_questions', label: t('footer.faq') },
    { href: '/contact', label: t('footer.contact') },
  ];

  return (
    <StaticPageShell title={t('page.notFound.title')} subtitle={t('page.notFound.subtitle')}>
      <div className="rounded-xl border border-gray-100 bg-white p-8 text-center">
        <p className="text-6xl font-bold text-gray-200">404</p>
        <ul className="mt-8 flex flex-wrap justify-center gap-3">
          {links.map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                className="inline-flex rounded-xl border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </StaticPageShell>
  );
}
