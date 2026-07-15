import { LegalPageView } from '@/modules/info/views/LegalPageView';
import { infoPageMetadata } from '@/modules/info/lib/metadata';

export async function generateMetadata() { return infoPageMetadata('terms'); }

export default function TermsPage() {
  return <LegalPageView pageId="terms" />;
}
