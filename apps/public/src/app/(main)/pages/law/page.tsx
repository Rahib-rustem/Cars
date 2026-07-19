import { LawView } from '@/modules/info/views/LawView';
import { infoPageMetadata } from '@/modules/info/lib/metadata';
import { loadInfoPage } from '@/modules/info/lib/loadInfoPage';

export async function generateMetadata() {
  return infoPageMetadata('law');
}

export default async function Page() {
  const { content } = await loadInfoPage('law');
  return <LawView initialContent={content} />;
}
