import { LawView } from '@/modules/info/views/LawView';
import { infoPageMetadata } from '@/modules/info/lib/metadata';
import { loadInfoPage } from '@/modules/info/lib/loadInfoPage';
import { InfoPageSchema } from '@/modules/info/components/InfoPageSchema';

export async function generateMetadata() {
  return infoPageMetadata('law');
}

export default async function Page() {
  const { content, locale } = await loadInfoPage('law');
  return (
    <>
      <InfoPageSchema pageId="law" locale={locale} content={content} />
      <LawView initialContent={content} />
    </>
  );
}
