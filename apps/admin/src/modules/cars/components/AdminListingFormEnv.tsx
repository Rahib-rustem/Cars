import { useMemo, type ReactNode } from 'react';
import { ListingFormEnvProvider, type ListingFormEnv, type ListingFormLink } from '@cars/listing-form';
import { adminHttp } from '@/services/client/adminHttp';
import { useAppSelector } from '@/store/hooks';
import { selectAuthLoading, selectAuthUser, selectIsAuthenticated } from '@/store/slices/authSlice';
import { t } from '@/shared/utils/t';

const SITE_URL = (import.meta.env.VITE_PUBLIC_SITE_URL ?? 'http://localhost:3000').replace(/\/$/, '');

/** Links inside the form point at the public site (terms, rules), not at the admin host. */
const SiteLink: ListingFormLink = ({ href, children, ...rest }) => (
  <a href={href.startsWith('/') ? `${SITE_URL}${href}` : href} {...rest}>
    {children}
  </a>
);

/**
 * Gives the shared listing form (`@cars/listing-form`) what it needs from the admin panel: the
 * panel's HTTP client (same session and single refresher), Azerbaijani texts, the admin session
 * (always signed in — no OTP step, no guest draft) and links to the public site.
 *
 * @param props.children - The page that renders the form.
 * @param props.orderListingEligible - Whether "Sifarişlə" may be offered: an active salon is
 *   selected (the server allows by-order only on such a salon's listing).
 * @returns The children inside `ListingFormEnvProvider`.
 *
 * @example
 * <AdminListingFormEnv orderListingEligible={dealer?.salonStatus === 'ACTIVE'}>
 *   <CreateListingForm … />
 * </AdminListingFormEnv>
 */
export function AdminListingFormEnv({
  children,
  orderListingEligible,
}: {
  children: ReactNode;
  orderListingEligible: boolean;
}) {
  const user = useAppSelector(selectAuthUser);
  const isAuthenticated = useAppSelector(selectIsAuthenticated);
  const isLoading = useAppSelector(selectAuthLoading);

  const env = useMemo<ListingFormEnv>(
    () => ({
      http: adminHttp,
      t,
      locale: 'az',
      auth: {
        user: user
          ? {
              id: user.userId,
              role: 'ADMIN',
              firstName: user.firstName,
              lastName: user.lastName,
              email: user.email,
              phone: null,
            }
          : null,
        isAuthenticated,
        isLoading,
        isSessionReady: isAuthenticated,
      },
      Link: SiteLink,
      orderListingEligible,
      // credit rate is an admin-only listing attribute (the old admin form had it too)
      allowCreditRate: true,
    }),
    [user, isAuthenticated, isLoading, orderListingEligible],
  );

  return <ListingFormEnvProvider env={env}>{children}</ListingFormEnvProvider>;
}
