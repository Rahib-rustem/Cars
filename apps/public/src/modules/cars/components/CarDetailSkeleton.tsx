import { Skeleton } from '@/design-system';

export function CarDetailSkeleton() {
  return (
    <article className="mx-auto max-w-7xl px-4 pt-4 pb-8 sm:px-6" aria-busy="true" aria-live="polite">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex gap-2">
          <Skeleton className="h-4 w-16" />
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-4 w-24" />
        </div>
        <Skeleton className="h-6 w-24 rounded-full" />
      </div>

      <div className="mb-6">
        <Skeleton className="h-7 w-[min(34rem,90%)] sm:h-8" />
      </div>

      <div className="grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <div
            className="space-y-3"
            style={{
              ['--hero-h' as string]: 'clamp(320px, 34vw, 480px)',
              width: 'min(100%, calc(var(--hero-h) * 1.5), 640px)',
            }}
          >
            <div style={{ height: 'var(--hero-h)' }}>
              <Skeleton className="h-full w-full rounded-2xl" />
            </div>
            <div className="flex gap-0.5">
              {Array.from({ length: 9 }, (_, i) => (
                <div key={i} className="min-w-0 flex-1" style={{ maxWidth: 84 }}>
                  <Skeleton className="h-12 w-full rounded-lg sm:h-14" />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Same order as the real page: contact card comes right after the gallery in
            DOM order, so mobile's single-column fallback shows it before specs/description. */}
        <aside className="space-y-4 lg:row-span-2 lg:sticky lg:top-3 lg:self-start">
          <div className="rounded-xl border border-gray-100 bg-white p-6 shadow-card">
            <div className="flex items-center justify-between gap-3">
              <Skeleton className="h-8 w-32" />
              <div className="flex shrink-0 items-center gap-2">
                <Skeleton className="h-9 w-9 rounded-full" />
                <Skeleton className="h-9 w-24 rounded-full" />
              </div>
            </div>
            <Skeleton className="mt-3 h-4 w-24" />
            <div className="mt-4 space-y-2 border-t border-gray-100 pt-4">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-full" />
            </div>
          </div>

          <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-card">
            <Skeleton className="h-4 w-16" />
            <Skeleton className="mt-2 h-5 w-28" />
            <div className="mt-4 grid grid-cols-2 gap-2">
              <Skeleton className="h-10 rounded-xl" />
              <Skeleton className="h-10 rounded-xl" />
            </div>
          </div>
        </aside>

        <div className="space-y-6 lg:col-span-2">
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
            <Skeleton className="mb-4 h-6 w-20" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="mt-2 h-4 w-[96%]" />
            <Skeleton className="mt-2 h-4 w-[88%]" />
            <Skeleton className="mt-2 h-4 w-[92%]" />
            <Skeleton className="mt-2 h-4 w-[74%]" />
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
        </div>
      </div>
    </article>
  );
}
