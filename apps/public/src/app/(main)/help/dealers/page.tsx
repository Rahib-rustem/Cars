import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

/** Showroom / dealer onboarding guide temporarily disabled in the public app. */
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function DealersHelpPage() {
  redirect('/');
}
