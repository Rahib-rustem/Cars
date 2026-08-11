import { LegalPageView } from '@/modules/info/views/LegalPageView';
import { infoPageMetadata } from '@/modules/info/lib/metadata';
import { loadInfoPage } from '@/modules/info/lib/loadInfoPage';

export async function generateMetadata() {
  return infoPageMetadata('importer-help');
}

export default async function ImporterHelpPage() {
  const { content } = await loadInfoPage('importer-help');
  return <LegalPageView pageId="importer-help" initialContent={content} />;
}
