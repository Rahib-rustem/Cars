import { ContactView } from '@/modules/info/views/ContactView';
import { infoPageMetadata } from '@/modules/info/lib/metadata';
import { loadInfoPage } from '@/modules/info/lib/loadInfoPage';
import { InfoPageSchema } from '@/modules/info/components/InfoPageSchema';

export async function generateMetadata() {
  return infoPageMetadata('contact');
}

export default async function Page() {
  const { content, locale } = await loadInfoPage('contact');
  return (
    <>
      <InfoPageSchema pageId="contact" locale={locale} content={content} />
      <ContactView initialContent={content} />
    </>
  );
}
