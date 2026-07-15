import { ContactView } from '@/modules/info/views/ContactView';
import { infoPageMetadata } from '@/modules/info/lib/metadata';

export async function generateMetadata() { return infoPageMetadata('contact'); }

export default function ContactPage() {
  return <ContactView />;
}
