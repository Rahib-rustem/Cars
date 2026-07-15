import { LawView } from '@/modules/info/views/LawView';
import { infoPageMetadata } from '@/modules/info/lib/metadata';

export async function generateMetadata() { return infoPageMetadata('law'); }

export default function LawPage() {
  return <LawView />;
}
