import { LegalPageView } from '@/modules/info/views/LegalPageView';
import { infoPageMetadata } from '@/modules/info/lib/metadata';

export async function generateMetadata() { return infoPageMetadata('privacy'); }

export default function PrivacyPage() {
  return <LegalPageView pageId="privacy" />;
}
