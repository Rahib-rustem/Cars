'use client';

import { useI18n } from '@/shared/contexts/I18nContext';
import { useInfoPageContent } from '../hooks/useInfoPageContent';
import type { InfoPageContent, InfoPageId } from '@cars/shared/info';
import { LegalDocument } from '../components/LegalDocument';
import { StaticPageShell } from '../components/StaticPageShell';

interface LegalPageViewProps {
  pageId: Extract<
    InfoPageId,
    | 'terms'
    | 'privacy'
    | 'cookies'
    | 'safety'
    | 'posting-rules'
    | 'dealers-help'
    | 'importer-help'
    | 'order-recommendations'
  >;
  initialContent?: InfoPageContent;
}

export function LegalPageView({ pageId, initialContent }: LegalPageViewProps) {
  const { t } = useI18n();
  const content = useInfoPageContent(pageId, initialContent);
  if (content.type !== 'legal') return null;

  return (
    <StaticPageShell
      pageId={pageId}
      title={content.hero.title}
      subtitle={content.hero.subtitle}
      lastUpdated={content.hero.lastUpdated}
      document
      hideSupport={pageId === 'dealers-help' || pageId === 'importer-help'}
    >
      <LegalDocument
        sections={content.sections}
        footnotes={content.footnotes}
        footerLinks={[
          { href: '/sehifeler/qaydalar', label: t('footer.postingRules') },
          { href: '/sehifeler/istifade-shertleri', label: t('footer.terms') },
          { href: '/komek/tez-tez-verilen-suallar', label: t('footer.faq') },
        ]}
      />
    </StaticPageShell>
  );
}
