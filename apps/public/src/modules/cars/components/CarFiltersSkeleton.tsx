import { Skeleton } from '@/design-system';

/** Instant filter chrome placeholder while CarFilters JS hydrates. */
export function CarFiltersSkeleton() {
  return (
    <div
      className="border-b border-primary-100/80 bg-gradient-to-b from-primary-50/90 via-primary-50/40 to-white"
      aria-busy="true"
      aria-hidden
    >
      <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 sm:py-5">
        <div className="hidden space-y-4 lg:block">
          <div className="grid grid-cols-5 items-center gap-1.5 rounded-2xl bg-white/90 p-2 ring-1 ring-black/[0.04]">
            {Array.from({ length: 5 }, (_, i) => (
              <Skeleton key={`cmd-${i}`} className="h-10 w-full rounded-lg" />
            ))}
          </div>
          <div className="grid grid-cols-12 items-end gap-2.5">
            <div className="col-span-3 space-y-1.5">
              <Skeleton className="h-3 w-14 rounded" />
              <Skeleton className="h-10 w-full rounded-lg" />
            </div>
            <div className="col-span-3 space-y-1.5">
              <Skeleton className="h-3 w-14 rounded" />
              <Skeleton className="h-10 w-full rounded-lg" />
            </div>
            <div className="col-span-2 space-y-1.5">
              <Skeleton className="h-3 w-14 rounded" />
              <Skeleton className="h-10 w-full rounded-lg" />
            </div>
            <div className="col-span-2 space-y-1.5">
              <Skeleton className="h-3 w-14 rounded" />
              <Skeleton className="h-10 w-full rounded-lg" />
            </div>
            <div className="col-span-2 flex gap-1.5">
              <Skeleton className="h-10 min-w-0 flex-1 rounded-lg" />
              <Skeleton className="h-10 min-w-0 flex-1 rounded-lg" />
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
