'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { Car } from '@cars/types';
import { EditListingForm } from '@cars/listing-form';
import { useI18n } from '@/shared/contexts/I18nContext';
import { apiClient } from '@/shared/libs/api';
import { dashboardApi } from '../services/dashboardApi';
import { PublicListingFormEnv } from '../components/PublicListingFormEnv';

interface Props {
  listingId: number;
  successPath?: string;
}

/** The edit-listing page. The form is `@cars/listing-form`'s `EditListingForm`, given the site's env here. */
export function EditListingView({ listingId, successPath = '/dashboard/listings' }: Props) {
  const router = useRouter();
  const { t } = useI18n();

  return (
    <PublicListingFormEnv>
      <EditListingForm
        listingId={listingId}
        load={(id) => apiClient.get<Car>(`/cars/${id}`).then((r) => r.data)}
        submit={(id, request) => dashboardApi.updateListing(id, request)}
        onDone={() => router.push(successPath)}
        breadcrumb={
          <Link href={successPath} className="hover:text-primary-600 hover:underline">
            {t('account.myListings')}
          </Link>
        }
      />
    </PublicListingFormEnv>
  );
}
