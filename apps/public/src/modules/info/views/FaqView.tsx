'use client';

import { useInfoPageContent } from '../hooks/useInfoPageContent';
import { FaqAccordion } from '../components/FaqAccordion';
import { StaticPageShell } from '../components/StaticPageShell';

export function FaqView() {
  const content = useInfoPageContent('faq');
  if (content.type !== 'faq') return null;

  return (
    <StaticPageShell title={content.hero.title} subtitle={content.hero.subtitle} wide document>
      <FaqAccordion categories={content.categories} />
    </StaticPageShell>
  );
}
