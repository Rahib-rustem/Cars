import { FaqView } from '@/modules/info/views/FaqView';
import { infoPageMetadata } from '@/modules/info/lib/metadata';
import { loadInfoPage } from '@/modules/info/lib/loadInfoPage';
import { JsonLd } from '@/shared/components/seo/JsonLd';
import { faqPageSchema } from '@cars/shared/seo';

export async function generateMetadata() {
  return infoPageMetadata('faq');
}

export default async function Page() {
  const { content } = await loadInfoPage('faq');
  return (
    <>
      {content.type === 'faq' && <JsonLd data={faqPageSchema(content)} />}
      <FaqView initialContent={content} />
    </>
  );
}
