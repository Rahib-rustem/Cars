import { LegalPageView } from '@/modules/info/views/LegalPageView';
import { infoPageMetadata } from '@/modules/info/lib/metadata';
import { loadInfoPage } from '@/modules/info/lib/loadInfoPage';
import { InfoPageSchema } from '@/modules/info/components/InfoPageSchema';

export async function generateMetadata() {
  return infoPageMetadata('dealers-help');
}

export default async function DealersHelpPage() {
  const { content, locale } = await loadInfoPage('dealers-help');
  return (
    <>
      <InfoPageSchema pageId="dealers-help" locale={locale} content={content} />
      <LegalPageView pageId="dealers-help" initialContent={content} />
    </>
  );
}
