'use client';

import { useI18n } from '@/shared/contexts/I18nContext';
import { useInfoPageContent } from '../hooks/useInfoPageContent';
import type { InfoPageId } from '@cars/shared/info';
import { LegalDocument } from '../components/LegalDocument';
import { StaticPageShell } from '../components/StaticPageShell';

interface LegalPageViewProps {
  pageId: Extract<
    InfoPageId,
    'terms' | 'privacy' | 'cookies' | 'safety' | 'posting-rules' | 'dealers-help' | 'order-recommendations'
  >;
}

export function LegalPageView({ pageId }: LegalPageViewProps) {
  const { t } = useI18n();
  const content = useInfoPageContent(pageId);
  if (content.type !== 'legal') return null;

  return (
    <StaticPageShell
      title={content.hero.title}
      subtitle={content.hero.subtitle}
      lastUpdated={content.hero.lastUpdated}
      document
    >
      <LegalDocument
        sections={content.sections}
        footnotes={content.footnotes}
        footerLinks={[
          { href: '/pages/rules', label: t('footer.postingRules') },
          { href: '/pages/terms-and-conditions', label: t('footer.terms') },
          { href: '/help/popular_questions', label: t('footer.faq') },
        ]}
      />
    </StaticPageShell>
  );
}
