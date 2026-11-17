import { LegalPageView } from '@/modules/info/views/LegalPageView';
import { infoPageMetadata } from '@/modules/info/lib/metadata';
import { loadInfoPage } from '@/modules/info/lib/loadInfoPage';
import { InfoPageSchema } from '@/modules/info/components/InfoPageSchema';

export async function generateMetadata() {
  return infoPageMetadata('posting-rules');
}

export default async function Page() {
  const { content, locale } = await loadInfoPage('posting-rules');
  return (
    <>
      <InfoPageSchema pageId="posting-rules" locale={locale} content={content} />
      <LegalPageView pageId="posting-rules" initialContent={content} />
    </>
  );
}
