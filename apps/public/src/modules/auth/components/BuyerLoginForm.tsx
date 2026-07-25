'use client';

import { useAuth } from '@/shared/contexts/AuthContext';
import { useLoginRedirect } from '@/shared/hooks/useLoginRedirect';
import { OtpAuthFlow } from './OtpAuthFlow';

export function BuyerLoginForm() {
  const { login } = useAuth();
  const redirectTo = useLoginRedirect('/');

  return (
    <OtpAuthFlow
      onSuccess={(response) => {
        login(response);
        // Full navigation after cookie session is set — avoids stuck auth skeleton
        // when client RSC prefetch fails amid hydration/chunk errors.
        window.location.assign(redirectTo);
      }}
    />
  );
}
