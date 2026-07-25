import { Skeleton } from '@/design-system';

/** Instant filter chrome placeholder while CarFilters JS hydrates. */
export function CarFiltersSkeleton() {
  return (
    <div
      className="border-b border-gray-100 bg-white"
      aria-busy="true"
      aria-hidden
    >
      <div className="mx-auto max-w-7xl px-4 py-3 sm:px-6">
        <div className="hidden gap-2 lg:grid lg:grid-cols-6">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-10 w-full rounded-lg" />
          ))}
        </div>
        <div className="flex gap-2 lg:hidden">
          <Skeleton className="h-10 flex-1 rounded-lg" />
          <Skeleton className="h-10 w-24 rounded-lg" />
        </div>
      </div>
    </div>
  );
}
