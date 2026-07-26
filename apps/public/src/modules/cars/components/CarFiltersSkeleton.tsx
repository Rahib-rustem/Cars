import { Skeleton } from '@/design-system';

/** Instant filter chrome placeholder while CarFilters JS hydrates. */
export function CarFiltersSkeleton() {
  return (
    <div className="border-b border-gray-200 bg-white" aria-busy="true" aria-hidden>
      <div className="mx-auto max-w-7xl px-4 pb-2.5 pt-1 sm:px-6 sm:pb-3 sm:pt-1.5">
        <div className="hidden space-y-2 lg:block">
          <div className="grid grid-cols-5 items-center gap-1.5">
            {Array.from({ length: 5 }, (_, i) => (
              <Skeleton key={`cmd-${i}`} className="h-10 w-full rounded-lg" />
            ))}
          </div>
          <div className="grid grid-cols-12 items-center gap-2">
            <div className="col-span-3">
              <Skeleton className="h-10 w-full rounded-lg" />
            </div>
            <div className="col-span-3">
              <Skeleton className="h-10 w-full rounded-lg" />
            </div>
            <div className="col-span-2">
              <Skeleton className="h-10 w-full rounded-lg" />
            </div>
            <div className="col-span-2">
              <Skeleton className="h-10 w-full rounded-lg" />
            </div>
            <div className="col-span-2">
              <Skeleton className="h-10 w-full rounded-lg" />
            </div>
          </div>
        </div>
        <div className="flex gap-2 lg:hidden">
          <Skeleton className="h-10 flex-1 rounded-lg" />
          <Skeleton className="h-10 flex-1 rounded-lg" />
        </div>
      </div>
    </div>
  );
}
