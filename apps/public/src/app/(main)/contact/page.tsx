import { ContactView } from '@/modules/info/views/ContactView';
import { infoPageMetadata } from '@/modules/info/lib/metadata';
import { loadInfoPage } from '@/modules/info/lib/loadInfoPage';

export async function generateMetadata() {
  return infoPageMetadata('contact');
}

export default async function Page() {
  const { content } = await loadInfoPage('contact');
  return <ContactView initialContent={content} />;
}
