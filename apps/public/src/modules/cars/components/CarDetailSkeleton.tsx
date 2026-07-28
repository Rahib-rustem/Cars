import { Skeleton } from '@/design-system';

export function CarDetailSkeleton() {
  return (
    <article className="mx-auto max-w-6xl px-4 py-8 sm:px-6" aria-busy="true" aria-live="polite">
      <div className="mb-6 flex gap-2">
        <Skeleton className="h-4 w-16" />
        <Skeleton className="h-4 w-20" />
        <Skeleton className="h-4 w-24" />
      </div>

      <div className="mb-6">
        <div className="flex flex-wrap gap-2">
          <Skeleton className="h-6 w-20 rounded-full" />
          <Skeleton className="h-6 w-24 rounded-full" />
          <Skeleton className="h-6 w-16 rounded-full" />
        </div>
        <Skeleton className="mt-4 h-10 w-[min(34rem,90%)]" />
        <Skeleton className="mt-2 h-5 w-40" />
        <Skeleton className="mt-3 h-4 w-28" />
      </div>

      <div className="grid gap-8 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <div className="rounded-2xl border border-gray-100 bg-white p-3 shadow-card">
            <Skeleton className="aspect-[16/10] w-full rounded-2xl" />
            <div className="mt-3 flex gap-2">
              {Array.from({ length: 7 }, (_, i) => (
                <Skeleton key={i} className="h-14 w-14 rounded-lg sm:h-16 sm:w-16" />
              ))}
            </div>
          </div>

          <section className="rounded-xl border border-gray-100 bg-white p-6 shadow-card">
            <Skeleton className="mb-5 h-6 w-44" />
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              {Array.from({ length: 12 }, (_, i) => (
                <div key={i}>
                  <Skeleton className="h-3 w-20" />
                  <Skeleton className="mt-2 h-5 w-24" />
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-xl border border-gray-100 bg-white p-6 shadow-card">
            <Skeleton className="mb-4 h-6 w-24" />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {Array.from({ length: 10 }, (_, i) => (
                <div key={i} className="flex items-center gap-2">
                  <Skeleton className="h-2 w-2 rounded-full" />
                  <Skeleton className="h-4 w-[80%]" />
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-xl border border-gray-100 bg-white p-6 shadow-card">
            <Skeleton className="mb-4 h-6 w-20" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="mt-2 h-4 w-[96%]" />
            <Skeleton className="mt-2 h-4 w-[88%]" />
            <Skeleton className="mt-2 h-4 w-[92%]" />
            <Skeleton className="mt-2 h-4 w-[74%]" />
          </section>
        </div>

        <aside className="space-y-4">
          <div className="rounded-xl border border-gray-100 bg-white p-6 shadow-card">
            <div className="flex justify-end gap-2">
              <Skeleton className="h-9 w-9 rounded-full" />
              <Skeleton className="h-9 w-9 rounded-full" />
            </div>
            <Skeleton className="mt-6 h-10 w-40" />
            <Skeleton className="mt-3 h-4 w-20" />
            <div className="mt-4 flex flex-wrap gap-2">
              <Skeleton className="h-8 w-28 rounded-full" />
              <Skeleton className="h-8 w-32 rounded-full" />
            </div>
          </div>

          <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-card">
            <Skeleton className="h-4 w-16" />
            <Skeleton className="mt-2 h-5 w-28" />
            <Skeleton className="mt-4 h-10 w-full rounded-xl" />
          </div>
        </aside>
      </div>
    </article>
  );
}
