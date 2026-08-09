import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

/** Legacy alias — /avtosalonlar/[slug] is canonical (matches DealerDetailView's own path building). */
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

interface PageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string>>;
}

export default async function DealerDetailLegacyRedirectPage({ params, searchParams }: PageProps) {
  const { slug } = await params;
  const query = await searchParams;
  const q = new URLSearchParams(query).toString();
  redirect(q ? `/avtosalonlar/${slug}?${q}` : `/avtosalonlar/${slug}`);
}
