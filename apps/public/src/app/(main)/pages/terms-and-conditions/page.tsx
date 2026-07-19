import { LegalPageView } from '@/modules/info/views/LegalPageView';
import { infoPageMetadata } from '@/modules/info/lib/metadata';
import { loadInfoPage } from '@/modules/info/lib/loadInfoPage';

export async function generateMetadata() {
  return infoPageMetadata('terms');
}

export default async function Page() {
  const { content } = await loadInfoPage('terms');
  return <LegalPageView pageId="terms" initialContent={content} />;
}
