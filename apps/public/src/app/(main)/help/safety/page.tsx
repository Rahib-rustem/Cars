import { LegalPageView } from '@/modules/info/views/LegalPageView';
import { infoPageMetadata } from '@/modules/info/lib/metadata';

export async function generateMetadata() { return infoPageMetadata('safety'); }

export default function SafetyPage() {
  return <LegalPageView pageId="safety" />;
}
