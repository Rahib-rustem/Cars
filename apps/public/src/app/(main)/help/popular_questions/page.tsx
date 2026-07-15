import { FaqView } from '@/modules/info/views/FaqView';
import { infoPageMetadata } from '@/modules/info/lib/metadata';

export async function generateMetadata() { return infoPageMetadata('faq'); }

export default function PopularQuestionsPage() {
  return <FaqView />;
}
