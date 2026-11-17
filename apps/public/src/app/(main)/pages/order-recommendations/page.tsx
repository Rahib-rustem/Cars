import { LegalPageView } from '@/modules/info/views/LegalPageView';
import { infoPageMetadata } from '@/modules/info/lib/metadata';
import { loadInfoPage } from '@/modules/info/lib/loadInfoPage';
import { InfoPageSchema } from '@/modules/info/components/InfoPageSchema';

export async function generateMetadata() {
  return infoPageMetadata('order-recommendations');
}

export default async function Page() {
  const { content, locale } = await loadInfoPage('order-recommendations');
  return (
    <>
      <InfoPageSchema pageId="order-recommendations" locale={locale} content={content} />
      <LegalPageView pageId="order-recommendations" initialContent={content} />
    </>
  );
}
