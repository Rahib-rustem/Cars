import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { EditListingForm } from '@cars/listing-form';
import type { Car, CreateCarRequest } from '@cars/types';
import { baseApi } from '@/services/baseApi';
import { adminHttp } from '@/services/client/adminHttp';
import { useAppDispatch } from '@/store/hooks';
import { t } from '@/shared/utils/t';
import { AdminListingFormEnv } from '../components/AdminListingFormEnv';

/** Where the edit page was opened from — it goes back there (the moderation queue or the listings). */
export interface AdminEditListingState {
  from?: string;
}

/**
 * Admin edit of a listing through the same form the seller uses (`EditListingForm`): vehicle
 * identity locked, everything else editable, saving sends it back to review (the server does that
 * for every edit). The listing is read from `GET /cars/{id}` — the full listing, which an admin may
 * see in any status — and saved with `PUT /api/admin/cars/{id}` (no ownership check).
 *
 * @returns The page.
 *
 * @example
 * navigate(`/cars/${car.id}/edit`, { state: { from: '/moderation' } satisfies AdminEditListingState });
 */
export function AdminEditListingView() {
  const { id } = useParams<{ id: string }>();
  const listingId = Number(id);
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useAppDispatch();
  const backTo = (location.state as AdminEditListingState | null)?.from ?? '/cars';
  // By-order stays offered for a salon's listing or one that is already by-order — the form
  // switches it off when not offered, which would silently change the listing on save.
  const [orderListingEligible, setOrderListingEligible] = useState(false);

  async function load(carId: number): Promise<Car> {
    const { data } = await adminHttp.get<Car>(`/cars/${carId}`);
    setOrderListingEligible(data.dealerId != null || data.availableByOrder);
    return data;
  }

  async function submit(carId: number, request: CreateCarRequest): Promise<Car> {
    const { data } = await adminHttp.put<Car>(`/admin/cars/${carId}`, request);
    // same caches the old updateCar mutation refreshed
    dispatch(baseApi.util.invalidateTags(['Cars', 'Statistics', 'ModerationQueue']));
    return data;
  }

  return (
    <AdminListingFormEnv orderListingEligible={orderListingEligible}>
      <EditListingForm
        listingId={listingId}
        load={load}
        submit={submit}
        onDone={() => navigate(backTo)}
        breadcrumb={
          <Link to={backTo} className="hover:text-primary-600 hover:underline">
            {backTo === '/moderation' ? t('admin.mod.title') : t('admin.cars.title')}
          </Link>
        }
      />
    </AdminListingFormEnv>
  );
}
