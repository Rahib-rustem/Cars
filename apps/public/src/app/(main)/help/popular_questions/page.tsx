import { FaqView } from '@/modules/info/views/FaqView';
import { infoPageMetadata } from '@/modules/info/lib/metadata';
import { loadInfoPage } from '@/modules/info/lib/loadInfoPage';

export async function generateMetadata() {
  return infoPageMetadata('faq');
}

export default async function Page() {
  const { content } = await loadInfoPage('faq');
  return <FaqView initialContent={content} />;
}
