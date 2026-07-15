import { LegalPageView } from '@/modules/info/views/LegalPageView';
import { infoPageMetadata } from '@/modules/info/lib/metadata';

export async function generateMetadata() { return infoPageMetadata('order-recommendations'); }

export default function OrderRecommendationsPage() {
  return <LegalPageView pageId="order-recommendations" />;
}
