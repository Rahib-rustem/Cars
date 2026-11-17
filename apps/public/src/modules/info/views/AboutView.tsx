'use client';

import Link from 'next/link';
import type { InfoPageContent } from '@cars/shared/info';
import { useI18n } from '@/shared/contexts/I18nContext';
import { useInfoPageContent } from '../hooks/useInfoPageContent';
import { StaticPageShell } from '../components/StaticPageShell';

export function AboutView({ initialContent }: { initialContent?: InfoPageContent }) {
  const { t } = useI18n();
  const content = useInfoPageContent('about', initialContent);
  if (content.type !== 'about') return null;

  return (
    <StaticPageShell infoPage="about" title={content.hero.title} subtitle={content.hero.subtitle}>
      <section className="rounded-xl border border-gray-100 bg-white p-6">
        <h2 className="text-xl font-bold text-gray-900">{content.mission.title}</h2>
        <div className="mt-3 flex flex-col gap-2.5 text-sm leading-relaxed text-gray-600">
          {content.mission.paragraphs.map((p) => (
            <p key={p.slice(0, 48)}>{p}</p>
          ))}
        </div>
      </section>

      <section className="mt-6 grid gap-4 sm:grid-cols-3">
        {content.values.map((v) => (
          <div key={v.title} className="rounded-xl border border-gray-100 bg-white p-5">
            <h3 className="font-semibold text-gray-900">{v.title}</h3>
            <p className="mt-1.5 text-sm text-gray-600">{v.description}</p>
          </div>
        ))}
      </section>

      <div className="mt-8 flex flex-wrap gap-3">
        <Link
          href="/elanlar/yarat"
          className="inline-flex items-center rounded-xl bg-primary-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-primary-700"
        >
          {t('nav.post')}
        </Link>
        <Link
          href="/elanlar"
          className="inline-flex items-center rounded-xl border border-gray-200 bg-white px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
        >
          {t('nav.cars')}
        </Link>
      </div>
    </StaticPageShell>
  );
}
