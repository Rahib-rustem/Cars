import { LegalPageView } from '@/modules/info/views/LegalPageView';
import { infoPageMetadata } from '@/modules/info/lib/metadata';
import { loadInfoPage } from '@/modules/info/lib/loadInfoPage';
import { InfoPageSchema } from '@/modules/info/components/InfoPageSchema';

export async function generateMetadata() {
  return infoPageMetadata('privacy');
}

export default async function Page() {
  const { content, locale } = await loadInfoPage('privacy');
  return (
    <>
      <InfoPageSchema pageId="privacy" locale={locale} content={content} />
      <LegalPageView pageId="privacy" initialContent={content} />
    </>
  );
}
