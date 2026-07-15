import { LegalPageView } from '@/modules/info/views/LegalPageView';
import { infoPageMetadata } from '@/modules/info/lib/metadata';

export async function generateMetadata() { return infoPageMetadata('cookies'); }

export default function CookiesPage() {
  return <LegalPageView pageId="cookies" />;
}
