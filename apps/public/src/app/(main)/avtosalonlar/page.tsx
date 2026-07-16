import { redirect } from 'next/navigation';

interface PageProps {
  searchParams: Promise<Record<string, string>>;
}

export default async function AvtosalonlarRedirectPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const q = new URLSearchParams(params).toString();
  redirect(q ? `/dealers?${q}` : '/dealers');
}
