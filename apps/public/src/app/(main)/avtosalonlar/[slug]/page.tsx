import { redirect } from 'next/navigation';

interface PageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string>>;
}

export default async function AvtosalonDetailRedirectPage({ params, searchParams }: PageProps) {
  const { slug } = await params;
  const query = await searchParams;
  const q = new URLSearchParams(query).toString();
  redirect(q ? `/dealers/${slug}?${q}` : `/dealers/${slug}`);
}
