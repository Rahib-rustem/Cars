import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CreateListingForm } from '@cars/listing-form';
import type { AdminCreateCarRequest, Car, CreateCarRequest } from '@cars/types';
import { Select } from '@cars/ui/components';
import { baseApi } from '@/services/baseApi';
import { adminHttp } from '@/services/client/adminHttp';
import { useGetDealersQuery } from '@/services/endpoints/dealers/dealersApi';
import { useAppDispatch } from '@/store/hooks';
import { t } from '@/shared/utils/t';
import { AdminListingFormEnv } from '../components/AdminListingFormEnv';

/**
 * Admin "Yeni elan": the same create flow users and dealers go through (`CreateListingForm` —
 * catalog cascade, photo/video upload, validators), plus the admin's choice of salon. Sent to
 * `POST /api/admin/cars`, which publishes at once (no review). With a salon chosen, the listing
 * shows the salon's own name and phone (the server takes them from the salon); without one it is a
 * private seller's listing with the contact the admin enters.
 *
 * @returns The page.
 *
 * @example
 * <Route path="cars/new" element={<ProtectedRoute requiredPermission="cars.create"><AdminCreateListingView /></ProtectedRoute>} />
 */
export function AdminCreateListingView() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { data: dealersPage } = useGetDealersQuery({ size: 200 });
  const [dealerId, setDealerId] = useState('');

  const dealers = useMemo(() => dealersPage?.content ?? [], [dealersPage]);
  const dealer = useMemo(() => dealers.find((d) => String(d.id) === dealerId) ?? null, [dealers, dealerId]);
  const dealerOptions = useMemo(
    () => dealers.map((d) => ({ value: String(d.id), label: d.companyName })),
    [dealers],
  );
  // what the server will show on a salon's listing (AdminDealerResponse.phone = salon phone, else the owner's)
  const contactOverride = useMemo(
    () => (dealer?.phone ? { name: dealer.companyName, phone: dealer.phone } : null),
    [dealer],
  );

  async function submit(request: CreateCarRequest): Promise<Car> {
    const body: AdminCreateCarRequest = { ...request, ...(dealer ? { dealerId: dealer.id } : {}) };
    const { data } = await adminHttp.post<Car>('/admin/cars', body);
    // same caches the old createCar mutation refreshed
    dispatch(baseApi.util.invalidateTags(['Cars', 'Statistics', 'ModerationQueue']));
    return data;
  }

  return (
    <AdminListingFormEnv orderListingEligible={dealer?.salonStatus === 'ACTIVE'}>
      <CreateListingForm
        submit={submit}
        onFinished={() => navigate('/cars')}
        contactOverride={contactOverride}
        ownerSection={
          <div className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6">
            <Select
              label={t('admin.cars.dealerOptional')}
              value={dealerId}
              onChange={(e) => setDealerId(e.target.value)}
              options={dealerOptions}
              placeholder={t('admin.cars.noDealer')}
            />
          </div>
        }
      />
    </AdminListingFormEnv>
  );
}
