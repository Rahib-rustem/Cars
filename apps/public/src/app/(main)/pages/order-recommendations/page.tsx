import { LegalPageView } from '@/modules/info/views/LegalPageView';
import { infoPageMetadata } from '@/modules/info/lib/metadata';
import { loadInfoPage } from '@/modules/info/lib/loadInfoPage';

export async function generateMetadata() {
  return infoPageMetadata('order-recommendations');
}

export default async function Page() {
  const { content } = await loadInfoPage('order-recommendations');
  return <LegalPageView pageId="order-recommendations" initialContent={content} />;
}
