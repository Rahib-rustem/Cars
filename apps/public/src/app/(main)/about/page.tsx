import { AboutView } from '@/modules/info/views/AboutView';
import { infoPageMetadata } from '@/modules/info/lib/metadata';
import { loadInfoPage } from '@/modules/info/lib/loadInfoPage';

export async function generateMetadata() {
  return infoPageMetadata('about');
}

export default async function Page() {
  const { content } = await loadInfoPage('about');
  return <AboutView initialContent={content} />;
}
