import type { Locale } from '@cars/shared/i18n';
import type { InfoPageContent, InfoPageId } from '@cars/shared/info';
import { INFO_PAGE_PATHS } from '@cars/shared/info';
import { webPageSchema, withLocale } from '@cars/shared/seo';
import { JsonLd } from '@/shared/components/seo/JsonLd';

const PAGE_TYPE: Partial<Record<InfoPageId, 'AboutPage' | 'ContactPage'>> = {
  about: 'AboutPage',
  contact: 'ContactPage',
};

/** WebPage for every help / legal / about page. Its BreadcrumbList comes with the visible trail
 * (StaticPageShell `infoPage`), so it is not repeated here. */
export function InfoPageSchema({
  pageId,
  locale,
  content,
}: {
  pageId: InfoPageId;
  locale: Locale;
  content: InfoPageContent;
}) {
  return (
    <JsonLd
      data={webPageSchema({
        name: content.hero.title,
        description: content.meta.description,
        path: withLocale(locale, INFO_PAGE_PATHS[pageId]),
        locale,
        type: PAGE_TYPE[pageId],
      })}
    />
  );
}
