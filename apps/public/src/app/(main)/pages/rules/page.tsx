import { LegalPageView } from '@/modules/info/views/LegalPageView';
import { infoPageMetadata } from '@/modules/info/lib/metadata';

export async function generateMetadata() { return infoPageMetadata('posting-rules'); }

export default function RulesPage() {
  return <LegalPageView pageId="posting-rules" />;
}
