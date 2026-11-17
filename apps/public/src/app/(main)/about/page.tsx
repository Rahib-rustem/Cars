import { AboutView } from '@/modules/info/views/AboutView';
import { infoPageMetadata } from '@/modules/info/lib/metadata';
import { loadInfoPage } from '@/modules/info/lib/loadInfoPage';
import { InfoPageSchema } from '@/modules/info/components/InfoPageSchema';

export async function generateMetadata() {
  return infoPageMetadata('about');
}

export default async function Page() {
  const { content, locale } = await loadInfoPage('about');
  return (
    <>
      <InfoPageSchema pageId="about" locale={locale} content={content} />
      <AboutView initialContent={content} />
    </>
  );
}
