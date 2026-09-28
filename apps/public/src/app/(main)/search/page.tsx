import type { Metadata } from 'next';
import { SearchView } from '@/modules/cars/views/SearchView';

// Utility page (live suggestions, no unique static content) — not a landing page, so it stays
// out of the index; the hub pages it links to (make/model) are what we want ranked.
export const metadata: Metadata = {
  robots: { index: false, follow: true },
};

export default function SearchPage() {
  return <SearchView />;
}
