import { FaqView } from '@/modules/info/views/FaqView';
import { infoPageMetadata } from '@/modules/info/lib/metadata';
import { loadInfoPage } from '@/modules/info/lib/loadInfoPage';
import { InfoPageSchema } from '@/modules/info/components/InfoPageSchema';
import { JsonLd } from '@/shared/components/seo/JsonLd';
import { faqPageSchema } from '@cars/shared/seo';

export async function generateMetadata() {
  return infoPageMetadata('faq');
}

export default async function Page() {
  const { content, locale } = await loadInfoPage('faq');
  return (
    <>
      <InfoPageSchema pageId="faq" locale={locale} content={content} />
      {content.type === 'faq' && <JsonLd data={faqPageSchema(content)} />}
      <FaqView initialContent={content} />
    </>
  );
}
