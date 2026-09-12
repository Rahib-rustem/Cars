import { Skeleton } from '@/design-system';

export function CarDetailSkeleton() {
  return (
    <article className="mx-auto max-w-7xl px-4 pt-4 pb-8 sm:px-6" aria-busy="true" aria-live="polite">
      <div className="mb-3 flex items-center justify-between gap-1.5">
        <div className="flex min-w-0 gap-1">
          <Skeleton className="h-4 w-16" />
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-4 w-12" />
        </div>
        <Skeleton className="h-4 w-24 shrink-0" />
      </div>

      <div className="mb-6">
        <Skeleton className="h-7 w-[min(34rem,90%)] sm:h-8" />
        {/* view count/date/report line, right under the title on mobile —
            matches CarDetailView's own header (not the price card below). */}
        <div className="mt-1.5 flex items-center justify-between gap-2 lg:hidden">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-8 w-8 rounded-full" />
        </div>
      </div>

      <div className="grid gap-3 lg:grid-cols-7 lg:gap-8">
        <div className="lg:col-span-4">
          <div
            className="space-y-3"
            style={{
              ['--hero-h' as string]: 'clamp(320px, 34vw, 480px)',
              width: 'min(100%, calc(var(--hero-h) * 1.5), 640px)',
            }}
          >
            <div className="relative" style={{ height: 'var(--hero-h)' }}>
              <Skeleton className="h-full w-full rounded-2xl" />
              <Skeleton className="absolute right-2 top-2 h-8 w-8 rounded-full lg:hidden" />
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

        {/* Same order as the real page: this card comes right after the gallery in DOM
            order, so mobile's single-column fallback shows it before description/extras. */}
        <aside className="space-y-2.5 lg:col-span-3 lg:row-span-2 lg:sticky lg:top-3 lg:space-y-4 lg:self-start">
          <div className="rounded-xl border border-gray-100 bg-white px-3.5 py-2.5 shadow-card sm:p-6">
            {/* price row */}
            <div className="flex items-center justify-between gap-3">
              <Skeleton className="h-7 w-32" />
              <div className="flex shrink-0 items-center gap-2">
                <Skeleton className="h-8 w-8 rounded-full" />
                <Skeleton className="h-8 w-20 rounded-full" />
              </div>
            </div>
            {/* contact — mirrors ContactSellerSection's own real markup: on
                mobile the name/avatar/location live in the sticky bottom
                bar instead (see that component), so nothing here has a
                mobile skeleton either, or this card would show an empty,
                bordered gap on mobile while the real content loads. */}
            <div className="hidden lg:mt-4 lg:block lg:border-t lg:border-gray-100 lg:pt-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2">
                  <Skeleton className="h-8 w-8 shrink-0 rounded-full" />
                  <Skeleton className="h-4 w-28" />
                </div>
                <Skeleton className="h-5 w-28" />
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2">
                <Skeleton className="h-10 rounded-lg" />
                <Skeleton className="h-10 rounded-lg" />
              </div>
            </div>
          </div>

          <section className="rounded-xl border border-gray-100 bg-white p-4 shadow-card sm:p-6">
            <Skeleton className="mb-3 h-5 w-40" />
            <dl className="grid grid-cols-3 gap-x-4 gap-y-3">
              {Array.from({ length: 18 }, (_, i) => (
                <div key={i}>
                  <Skeleton className="h-3 w-14" />
                  <Skeleton className="mt-1.5 h-4 w-16" />
                </div>
              ))}
            </dl>
          </section>
        </aside>

        <div className="space-y-6 lg:col-span-4">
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
