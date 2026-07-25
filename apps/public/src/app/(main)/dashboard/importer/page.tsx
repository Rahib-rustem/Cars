import { redirect } from 'next/navigation';

/** Importer applications temporarily disabled in the public app. */
export default function ImporterApplicationPage() {
  redirect('/dashboard');
}
