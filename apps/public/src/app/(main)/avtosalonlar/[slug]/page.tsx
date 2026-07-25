import { redirect } from 'next/navigation';

/** Avtosalonlar catalog temporarily disabled in the public app. */
export default function AvtosalonDetailRedirectPage() {
  redirect('/');
}
