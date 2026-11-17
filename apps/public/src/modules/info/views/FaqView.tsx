'use client';

import type { InfoPageContent } from '@cars/shared/info';
import { useInfoPageContent } from '../hooks/useInfoPageContent';
import { FaqAccordion } from '../components/FaqAccordion';
import { StaticPageShell } from '../components/StaticPageShell';

export function FaqView({ initialContent }: { initialContent?: InfoPageContent }) {
  const content = useInfoPageContent('faq', initialContent);
  if (content.type !== 'faq') return null;

  return (
    <StaticPageShell infoPage="faq" title={content.hero.title} subtitle={content.hero.subtitle} wide document>
      <FaqAccordion categories={content.categories} />
    </StaticPageShell>
  );
}
