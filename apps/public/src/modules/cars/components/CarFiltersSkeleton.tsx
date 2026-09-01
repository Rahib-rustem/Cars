import { Skeleton } from '@/design-system';

/** Instant filter chrome placeholder while CarFilters JS hydrates. */
export function CarFiltersSkeleton() {
  return (
    <div className="border-b border-gray-200 bg-white" aria-busy="true" aria-hidden>
      <div className="mx-auto max-w-7xl px-4 pb-2.5 pt-1 sm:px-6 sm:pb-3 sm:pt-1.5">
        <div className="hidden space-y-2 lg:block">
          <div className="grid grid-cols-12 items-center gap-1.5">
            <Skeleton className="col-span-2 h-10 w-full rounded-lg" />
            <Skeleton className="col-span-2 h-10 w-full rounded-lg" />
            <Skeleton className="col-span-2 h-10 w-full rounded-lg" />
            <Skeleton className="col-span-4 h-10 w-full rounded-lg" />
            <Skeleton className="col-span-2 h-10 w-full rounded-lg" />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={`chip-${i}`} className="h-10 w-24 rounded-lg" />
            ))}
          </div>
        </div>
        <div className="lg:hidden">
          <Skeleton className="h-10 w-full rounded-lg" />
        </div>
      </div>
    </div>
  );
}
