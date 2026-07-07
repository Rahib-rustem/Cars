'use client';

import { useSearchParams } from 'next/navigation';

/** Safe post-login redirect from ?redirect= query param. */
export function useLoginRedirect(fallback = '/'): string {
  const params = useSearchParams();
  const redirect = params.get('redirect');
  if (redirect && redirect.startsWith('/') && !redirect.startsWith('//')) {
    return redirect;
  }
  return fallback;
}
