'use client';

import type { InfoPageContent } from '@cars/shared/info';
import { useInfoPageContent } from '../hooks/useInfoPageContent';
import { StaticPageShell } from '../components/StaticPageShell';

export function LawView({ initialContent }: { initialContent?: InfoPageContent }) {
  const content = useInfoPageContent('law', initialContent);
  if (content.type !== 'law') return null;

  return (
    <StaticPageShell infoPage="law" title={content.hero.title} subtitle={content.hero.subtitle} document>
      <ul className="space-y-4">
        {content.links.map((link) => (
          <li key={link.href}>
            <a
              href={link.href}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[15px] font-medium text-primary-600 hover:underline"
            >
              {link.label}
            </a>
            {link.description && <p className="mt-1 text-sm text-gray-500">{link.description}</p>}
          </li>
        ))}
      </ul>
    </StaticPageShell>
  );
}
