'use client';

import { useSearchParams } from 'next/navigation';
import { safeInternalPath } from '@cars/shared/security';

/** Safe post-login redirect from ?redirect= query param. */
export function useLoginRedirect(fallback = '/'): string {
  const params = useSearchParams();
  return safeInternalPath(params.get('redirect'), fallback);
}
