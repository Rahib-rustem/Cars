import { redirect } from 'next/navigation';

export default function LegalTermsRedirectPage() {
  redirect('/pages/terms-and-conditions');
}
