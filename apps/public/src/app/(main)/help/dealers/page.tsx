import { LegalPageView } from '@/modules/info/views/LegalPageView';
import { infoPageMetadata } from '@/modules/info/lib/metadata';
import { loadInfoPage } from '@/modules/info/lib/loadInfoPage';

export async function generateMetadata() {
  return infoPageMetadata('dealers-help');
}

export default async function DealersHelpPage() {
  const { content } = await loadInfoPage('dealers-help');
  return <LegalPageView pageId="dealers-help" initialContent={content} />;
}
