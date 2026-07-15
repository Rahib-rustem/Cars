import { LegalPageView } from '@/modules/info/views/LegalPageView';
import { infoPageMetadata } from '@/modules/info/lib/metadata';

export async function generateMetadata() { return infoPageMetadata('dealers-help'); }

export default function DealersHelpPage() {
  return <LegalPageView pageId="dealers-help" />;
}
