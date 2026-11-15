import type { ReactNode } from 'react';
import { notFound } from 'next/navigation';
import { getCar } from '@/modules/cars/views/CarDetailView';

interface LayoutProps {
  children: ReactNode;
  params: Promise<{ slug: string }>;
}

/**
 * A deleted or unknown listing answers a real HTTP 404. This segment's loading.tsx wraps the page
 * — not this layout — in Suspense, so the skeleton streamed first and the page's notFound() came
 * too late to change the status: before 2026-11-15 a deleted listing was "not found" with 200
 * (a soft 404). Checked here, before anything streams. getCar's fetch is the page's own (same URL,
 * memoized per request and cached), so this costs no extra API call.
 */
export default async function CarDetailLayout({ children, params }: LayoutProps) {
  const { slug } = await params;
  if (!(await getCar(slug))) notFound();
  return children;
}
