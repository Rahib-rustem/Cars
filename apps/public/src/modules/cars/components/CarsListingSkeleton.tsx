import { Skeleton } from '@cars/ui/components';
import { CarCardSkeleton } from './CarCardSkeleton';

const DEFAULT_COUNT = 12;

interface CarsListingSkeletonProps {
  count?: number;
}

/** Full listing preload — mirrors CarsListingInfinite layout (no spinner). */
export function CarsListingSkeleton({ count = DEFAULT_COUNT }: CarsListingSkeletonProps) {
  return (
    <div className="space-y-5" aria-busy="true" aria-live="polite">
      <div className="flex min-h-6 items-center justify-between gap-4">
        <Skeleton className="h-4 w-36" />
        <Skeleton className="h-3 w-16" />
      </div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: count }, (_, i) => (
          <CarCardSkeleton
            key={`listing-skel-${i}`}
            className="min-w-0 motion-safe:animate-fadeIn"
            style={{ animationDelay: `${Math.min(i, 8) * 40}ms`, contain: 'layout' }}
          />
        ))}
      </div>
    </div>
  );
}
