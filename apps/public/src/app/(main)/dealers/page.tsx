import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

/** Legacy alias — /avtosalonlar is canonical (matches DealerDetailView's own path building). */
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

interface PageProps {
  searchParams: Promise<Record<string, string>>;
}

export default async function DealersLegacyRedirectPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const q = new URLSearchParams(params).toString();
  redirect(q ? `/avtosalonlar?${q}` : '/avtosalonlar');
}
