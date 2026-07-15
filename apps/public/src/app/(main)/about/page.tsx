import { AboutView } from '@/modules/info/views/AboutView';
import { infoPageMetadata } from '@/modules/info/lib/metadata';

export async function generateMetadata() { return infoPageMetadata('about'); }

export default function AboutPage() {
  return <AboutView />;
}
