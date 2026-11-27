'use client';

import { useMemo, type ReactNode } from 'react';
import Link from 'next/link';
import { ListingFormEnvProvider, type ListingFormEnv, type ListingFormLink } from '@cars/listing-form';
import { OtpAuthFlow } from '@/modules/auth/components/OtpAuthFlow';
import { useAuth } from '@/shared/contexts/AuthContext';
import { useI18n } from '@/shared/contexts/I18nContext';
import { apiClient, ensureCsrf } from '@/shared/libs/api';

/** `next/link` for the form's string hrefs (its own `href` type also takes URL objects). */
const SiteLink: ListingFormLink = (props) => <Link {...props} />;

/**
 * Gives the shared listing form (`@cars/listing-form`) what it needs from the site: the site's API
 * client (cookies, CSRF, silent refresh), its translations, the session, `next/link` and the OTP
 * sign-in a guest passes at publish. Wraps the create and edit views.
 *
 * @param props.children - The view that renders the form.
 * @returns The children inside `ListingFormEnvProvider`.
 *
 * @example
 * <PublicListingFormEnv><CreateListingViewContent successPath="/account" /></PublicListingFormEnv>
 */
export function PublicListingFormEnv({ children }: { children: ReactNode }) {
  const { t, locale } = useI18n();
  const { user, isAuthenticated, isLoading, isSessionReady, login, patchUser } = useAuth();

  const env = useMemo<ListingFormEnv>(
    () => ({
      http: apiClient,
      t,
      locale,
      auth: { user, isAuthenticated, isLoading, isSessionReady, login, patchUser },
      Link: SiteLink,
      renderSignIn: ({ onSuccess, disabled }) => <OtpAuthFlow onSuccess={onSuccess} disabled={disabled} />,
      ensureCsrf,
    }),
    [t, locale, user, isAuthenticated, isLoading, isSessionReady, login, patchUser],
  );

  return <ListingFormEnvProvider env={env}>{children}</ListingFormEnvProvider>;
}
