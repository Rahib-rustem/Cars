import { Skeleton } from '@/design-system';
import { CarFiltersSkeleton } from '@/modules/cars/components/CarFiltersSkeleton';
import { CarsListingSkeleton } from '@/modules/cars/components/CarsListingSkeleton';

/** Instant route shell for client navigations — chrome first, cards can wait. */
export default function MainLoading() {
  return (
    <>
      <CarFiltersSkeleton />
      <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6">
        <Skeleton className="mb-3 h-7 w-48" />
        <CarsListingSkeleton />
      </div>
    </>
  );
}
