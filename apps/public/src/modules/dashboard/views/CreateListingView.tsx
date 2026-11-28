'use client';

import { useRouter } from 'next/navigation';
import { contactPrefillFromUser, CreateListingForm, mergeContactPrefill, type ListingFormState } from '@cars/listing-form';
import { dashboardApi } from '../services/dashboardApi';
import { accountApi } from '@/modules/account/services/accountApi';
import { PublicListingFormEnv } from '../components/PublicListingFormEnv';

interface CreateListingViewProps {
  successPath?: string;
}

/**
 * The site's contact prefill for a signed-in seller: the session's name/phone, then the account
 * summary; a dealer's salon name/phone replace both (the server stores the salon's). Each source
 * is optional — a failed one keeps what the earlier ones gave.
 *
 * @param user - The signed-in user from the session.
 * @returns `contactName` / `contactPhone` to prefill (either may be missing).
 *
 * @example
 * await loadSiteContactPrefill(user); // { contactName: 'Avtoline Test Motors', contactPhone: '+994500000101' }
 */
async function loadSiteContactPrefill(user: Parameters<typeof contactPrefillFromUser>[0] & { role: string }): Promise<Partial<ListingFormState>> {
  let prefill = contactPrefillFromUser(user);

  try {
    const summary = await accountApi.getSummary();
    const summaryName = `${summary.firstName} ${summary.lastName}`.trim();
    prefill = mergeContactPrefill(prefill, {
      name: summaryName || null,
      phone: summary.phone || null,
    });
  } catch {
    /* keep session prefill */
  }

  if (user.role === 'DEALER') {
    try {
      const dealer = await dashboardApi.getMyProfile();
      // The salon's name/phone win over the person's: the server stores the salon's on every dealer listing.
      prefill = mergeContactPrefill(
        { contactName: dealer.companyName || undefined, contactPhone: dealer.phone || undefined },
        { name: prefill.contactName, phone: prefill.contactPhone },
      );
    } catch {
      /* keep prior prefill */
    }
  }

  return prefill;
}

/** The create-listing page. The flow itself is `@cars/listing-form`'s `CreateListingForm`, given the site's env here. */
export function CreateListingView({ successPath }: CreateListingViewProps) {
  const router = useRouter();

  return (
    <PublicListingFormEnv>
      <CreateListingForm
        submit={(request) => dashboardApi.createListing(request)}
        loadContactPrefill={loadSiteContactPrefill}
        onFinished={(_created, role) => {
          // Listing is created as pending; approve/reject arrives later via notifications
          router.push(successPath ?? (role === 'DEALER' ? '/dashboard/listings' : '/account'));
        }}
      />
    </PublicListingFormEnv>
  );
}
