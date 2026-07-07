'use client';

import { useRouter } from 'next/navigation';
import { useAuth } from '@/shared/contexts/AuthContext';
import { useLoginRedirect } from '@/shared/hooks/useLoginRedirect';
import { OtpAuthFlow } from './OtpAuthFlow';

export function BuyerLoginForm() {
  const router = useRouter();
  const { login } = useAuth();
  const redirectTo = useLoginRedirect('/');

  return (
    <OtpAuthFlow
      onSuccess={(response) => {
        login(response);
        router.push(redirectTo);
      }}
    />
  );
}
