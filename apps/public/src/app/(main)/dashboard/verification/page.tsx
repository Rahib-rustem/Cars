import { redirect } from 'next/navigation';

/** Salon profile temporarily disabled with Salon/Official badges. */
export default function SalonVerificationPage() {
  redirect('/dashboard/account');
}
