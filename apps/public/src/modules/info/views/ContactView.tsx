'use client';

import Link from 'next/link';
import type { InfoPageContent } from '@cars/shared/info';
import { useInfoPageContent } from '../hooks/useInfoPageContent';
import { StaticPageShell } from '../components/StaticPageShell';

export function ContactView({ initialContent }: { initialContent?: InfoPageContent }) {
  const content = useInfoPageContent('contact', initialContent);
  if (content.type !== 'contact') return null;

  return (
    <StaticPageShell infoPage="contact" title={content.hero.title} subtitle={content.hero.subtitle}>
      <div className="grid gap-6 sm:grid-cols-2">
        {content.channels.map((ch) => (
          <div key={ch.id} className="rounded-xl border border-gray-100 bg-white p-6">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">{ch.label}</p>
            {ch.href ? (
              <a href={ch.href} className="mt-2 block text-lg font-semibold text-primary-600 hover:underline">
                {ch.value}
              </a>
            ) : (
              <p className="mt-2 text-lg font-semibold text-gray-900">{ch.value}</p>
            )}
            {ch.hint && <p className="mt-2 text-sm text-gray-500">{ch.hint}</p>}
          </div>
        ))}
      </div>

      <section className="mt-10 rounded-xl border border-gray-100 bg-white p-6 sm:p-8">
        <h2 className="text-lg font-bold text-gray-900">{content.topicsTitle}</h2>
        <ul className="mt-4 flex flex-col gap-2">
          {content.topics.map((topic) => (
            <li key={topic.href}>
              <Link href={topic.href} className="text-sm text-primary-600 hover:underline">
                {topic.label}
              </Link>
            </li>
          ))}
        </ul>
        {content.responseNote.trim() ? (
          <p className="mt-6 text-sm text-gray-500">{content.responseNote}</p>
        ) : null}
      </section>
    </StaticPageShell>
  );
}
