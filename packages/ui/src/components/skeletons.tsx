import type { ReactNode } from 'react';
import { cn } from '../cn';
import { Skeleton, SkeletonCircle, SkeletonText } from './Skeleton';

function SectionCard({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'overflow-hidden rounded-xl border border-gray-100 bg-white shadow-card',
        className,
      )}
    >
      {children}
    </div>
  );
}

/** Default full-area placeholder — replaces spinner PageLoader. */
export function PageSkeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn('mx-auto w-full max-w-3xl space-y-6 py-8', className)}
      aria-busy="true"
      aria-live="polite"
    >
      <div className="space-y-2">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-4 w-72 max-w-full" />
      </div>
      <SectionCard className="space-y-4 p-5">
        <Skeleton className="h-4 w-28" />
        <div className="grid gap-4 sm:grid-cols-2">
          <Skeleton className="h-10 w-full rounded-lg" />
          <Skeleton className="h-10 w-full rounded-lg" />
          <Skeleton className="h-10 w-full rounded-lg" />
          <Skeleton className="h-10 w-full rounded-lg" />
        </div>
        <Skeleton className="h-24 w-full rounded-lg" />
      </SectionCard>
      <SectionCard className="space-y-3 p-5">
        <Skeleton className="h-4 w-36" />
        <SkeletonText lines={3} />
      </SectionCard>
    </div>
  );
}

export function ListingRowsSkeleton({
  rows = 5,
  className,
  showFooter = true,
}: {
  rows?: number;
  className?: string;
  showFooter?: boolean;
}) {
  return (
    <div className={cn(className)} aria-busy="true" aria-live="polite">
      <SectionCard>
        <ul className="divide-y divide-gray-50">
          {Array.from({ length: rows }, (_, i) => (
            <li key={i} className="relative flex flex-wrap items-start gap-4 p-4">
              <Skeleton className="h-16 w-24 shrink-0 rounded-lg" />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Skeleton className="h-5 w-48 max-w-[70%]" />
                  <Skeleton className="h-5 w-14 rounded-full" />
                </div>
                <Skeleton className="mt-1.5 h-4 w-64 max-w-full" />
                <Skeleton className="mt-2.5 h-8 w-[7.5rem] rounded-lg" />
              </div>
            </li>
          ))}
        </ul>
        {showFooter && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 px-4 py-3">
            <Skeleton className="h-4 w-28" />
            <div className="flex items-center gap-2">
              <Skeleton className="h-8 w-20 rounded-lg" />
              <Skeleton className="h-4 w-16" />
              <Skeleton className="h-8 w-20 rounded-lg" />
            </div>
          </div>
        )}
      </SectionCard>
    </div>
  );
}

/** Mirrors BuyerAccountView layout: header, tabs, stats, phone, filters, listings. */
export function BuyerAccountSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn('space-y-8', className)} aria-busy="true" aria-live="polite">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-2">
          <Skeleton className="h-8 w-40" />
          <Skeleton className="h-4 w-56 max-w-full" />
        </div>
        <Skeleton className="h-10 w-36 rounded-lg" />
      </div>

      <div className="flex gap-1 overflow-hidden rounded-lg border border-gray-100 bg-gray-50 p-1">
        <Skeleton className="h-9 w-32 rounded-md" />
        <Skeleton className="h-9 w-28 rounded-md" />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {Array.from({ length: 3 }, (_, i) => (
          <SectionCard key={i} className="px-5 py-4">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="mt-2 h-8 w-12" />
          </SectionCard>
        ))}
      </div>

      <SectionCard className="px-5 py-4">
        <div className="flex items-center gap-3">
          <SkeletonCircle className="h-10 w-10" />
          <div className="space-y-1.5">
            <Skeleton className="h-3 w-16" />
            <Skeleton className="h-4 w-36" />
          </div>
        </div>
      </SectionCard>

      <div className="space-y-4">
        <Skeleton className="h-6 w-36" />
        <FilterBarSkeleton />
        <ListingRowsSkeleton rows={4} />
      </div>
    </div>
  );
}

export function FilterBarSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn('flex flex-wrap gap-2', className)} aria-hidden>
      {Array.from({ length: 5 }, (_, i) => (
        <Skeleton
          key={i}
          className={cn('h-8 rounded-full', i === 0 ? 'w-[4.5rem]' : 'w-24')}
        />
      ))}
    </div>
  );
}

export function DashboardSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn('space-y-8', className)} aria-busy="true" aria-live="polite">
      <div className="flex items-center justify-between gap-4">
        <div className="space-y-2">
          <Skeleton className="h-8 w-40" />
          <Skeleton className="h-4 w-32" />
        </div>
        <Skeleton className="h-10 w-32 rounded-lg" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <SectionCard key={i} className="space-y-3 p-5">
            <div className="flex items-center justify-between">
              <Skeleton className="h-3.5 w-20" />
              <SkeletonCircle className="h-8 w-8" />
            </div>
            <Skeleton className="h-8 w-16" />
          </SectionCard>
        ))}
      </div>

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <Skeleton className="h-5 w-36" />
          <Skeleton className="h-4 w-20" />
        </div>
        <ListingRowsSkeleton rows={4} />
      </div>

      <div className="space-y-4">
        <Skeleton className="h-5 w-28" />
        <SectionCard className="divide-y divide-gray-50">
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i} className="flex items-center gap-3 px-4 py-3">
              <SkeletonCircle className="h-9 w-9" />
              <div className="min-w-0 flex-1 space-y-1.5">
                <Skeleton className="h-3.5 w-40" />
                <Skeleton className="h-3 w-56 max-w-full" />
              </div>
              <Skeleton className="h-3 w-12" />
            </div>
          ))}
        </SectionCard>
      </div>
    </div>
  );
}

/** Mirrors admin AiControlView: KPIs, services, billing, toggles, usage/events tables. */
export function AiControlSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn('space-y-6', className)} aria-busy="true" aria-live="polite">
      <div className="space-y-2">
        <Skeleton className="h-3 w-28" />
        <Skeleton className="h-7 w-56 max-w-full" />
        <Skeleton className="h-4 w-80 max-w-full" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <SectionCard key={i} className="space-y-2 p-5">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-8 w-20" />
          </SectionCard>
        ))}
      </div>

      <section className="space-y-3">
        <Skeleton className="h-6 w-36" />
        <div className="grid gap-3 md:grid-cols-3">
          {Array.from({ length: 3 }, (_, i) => (
            <SectionCard key={i} className="space-y-2 p-5">
              <div className="flex items-center justify-between gap-2">
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-5 w-16 rounded-full" />
              </div>
              <Skeleton className="h-3.5 w-32" />
              <Skeleton className="h-3.5 w-28" />
            </SectionCard>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <Skeleton className="h-6 w-28" />
        <Skeleton className="h-4 w-72 max-w-full" />
        <div className="grid gap-4 lg:grid-cols-2">
          {Array.from({ length: 2 }, (_, i) => (
            <SectionCard key={i} className="space-y-3 p-5">
              <div className="flex items-center justify-between gap-2">
                <div className="space-y-1.5">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-3 w-16" />
                </div>
                <Skeleton className="h-5 w-16 rounded-full" />
              </div>
              <Skeleton className="h-10 w-full rounded-lg" />
              <Skeleton className="h-10 w-full rounded-lg" />
              <Skeleton className="h-10 w-full rounded-lg" />
              <Skeleton className="h-10 w-full rounded-lg" />
              <div className="flex gap-2">
                <Skeleton className="h-10 w-24 rounded-lg" />
                <Skeleton className="h-10 w-28 rounded-lg" />
              </div>
            </SectionCard>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <Skeleton className="h-6 w-40" />
        <div className="max-w-2xl space-y-3">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="space-y-1.5">
              <Skeleton className="h-3.5 w-44" />
              <Skeleton className="h-3 w-56 max-w-full" />
              <Skeleton className="h-10 w-full rounded-lg" />
            </div>
          ))}
          <Skeleton className="h-10 w-24 rounded-lg" />
        </div>
      </section>

      <section className="space-y-3">
        <Skeleton className="h-6 w-32" />
        <SectionCard>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 px-4 py-3">
            <Skeleton className="h-9 w-48 rounded-lg" />
            <Skeleton className="h-4 w-24" />
          </div>
          <div className="divide-y divide-gray-50">
            {Array.from({ length: 5 }, (_, i) => (
              <div key={i} className="grid grid-cols-3 gap-3 px-4 py-3 sm:grid-cols-6">
                <Skeleton className="h-3.5 w-full" />
                <Skeleton className="h-3.5 w-full" />
                <Skeleton className="h-3.5 w-full" />
                <Skeleton className="hidden h-3.5 w-full sm:block" />
                <Skeleton className="hidden h-3.5 w-full sm:block" />
                <Skeleton className="hidden h-3.5 w-full sm:block" />
              </div>
            ))}
          </div>
          <div className="flex items-center justify-between border-t border-gray-100 px-4 py-3">
            <Skeleton className="h-4 w-28" />
            <div className="flex gap-2">
              <Skeleton className="h-8 w-20 rounded-lg" />
              <Skeleton className="h-8 w-20 rounded-lg" />
            </div>
          </div>
        </SectionCard>
      </section>

      <section className="space-y-3">
        <Skeleton className="h-6 w-40" />
        <SectionCard>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 px-4 py-3">
            <Skeleton className="h-9 w-48 rounded-lg" />
            <Skeleton className="h-4 w-24" />
          </div>
          <div className="divide-y divide-gray-50">
            {Array.from({ length: 5 }, (_, i) => (
              <div key={i} className="grid grid-cols-3 gap-3 px-4 py-3 sm:grid-cols-6">
                <Skeleton className="h-3.5 w-full" />
                <Skeleton className="h-3.5 w-full" />
                <Skeleton className="h-3.5 w-full" />
                <Skeleton className="hidden h-3.5 w-full sm:block" />
                <Skeleton className="hidden h-3.5 w-full sm:block" />
                <Skeleton className="hidden h-3.5 w-full sm:block" />
              </div>
            ))}
          </div>
          <div className="flex items-center justify-between border-t border-gray-100 px-4 py-3">
            <Skeleton className="h-4 w-28" />
            <div className="flex gap-2">
              <Skeleton className="h-8 w-20 rounded-lg" />
              <Skeleton className="h-8 w-20 rounded-lg" />
            </div>
          </div>
        </SectionCard>
      </section>
    </div>
  );
}

/** Admin home: title + 4 KPIs + 2 chart cards (not the public dealer DashboardSkeleton). */
export function AdminDashboardSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn('space-y-6', className)} aria-busy="true" aria-live="polite">
      <Skeleton className="h-8 w-44" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <SectionCard key={i} className="space-y-3 p-5">
            <div className="flex items-center justify-between">
              <Skeleton className="h-3.5 w-24" />
              <SkeletonCircle className="h-8 w-8" />
            </div>
            <Skeleton className="h-8 w-16" />
          </SectionCard>
        ))}
      </div>
      <div className="grid gap-6 xl:grid-cols-2">
        {Array.from({ length: 2 }, (_, i) => (
          <SectionCard key={i} className="space-y-4 p-5">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-[220px] w-full rounded-lg" />
          </SectionCard>
        ))}
      </div>
    </div>
  );
}

/** Admin statistics: title + 3 chart cards in 2-col grid. */
export function StatisticsSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn('space-y-6', className)} aria-busy="true" aria-live="polite">
      <Skeleton className="h-8 w-40" />
      <div className="grid gap-6 xl:grid-cols-2">
        {Array.from({ length: 3 }, (_, i) => (
          <SectionCard key={i} className="space-y-4 p-5">
            <Skeleton className="h-5 w-48" />
            <Skeleton className="h-[250px] w-full rounded-lg" />
          </SectionCard>
        ))}
      </div>
    </div>
  );
}

/** Admin table list page: header + CTA + searchable table. */
export function AdminTablePageSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn('space-y-5', className)} aria-busy="true" aria-live="polite">
      <div className="flex items-center justify-between gap-3">
        <div className="space-y-2">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-4 w-72 max-w-full" />
        </div>
        <Skeleton className="h-10 w-32 rounded-lg" />
      </div>
      <SectionCard>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 px-4 py-3">
          <Skeleton className="h-9 w-52 rounded-lg" />
          <Skeleton className="h-4 w-24" />
        </div>
        <div className="divide-y divide-gray-50">
          {Array.from({ length: 8 }, (_, i) => (
            <div key={i} className="grid grid-cols-2 gap-3 px-4 py-3 sm:grid-cols-5">
              <Skeleton className="h-3.5 w-full" />
              <Skeleton className="h-3.5 w-full" />
              <Skeleton className="hidden h-3.5 w-full sm:block" />
              <Skeleton className="hidden h-3.5 w-full sm:block" />
              <Skeleton className="hidden h-3.5 w-full sm:block" />
            </div>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}

/** Admin roles: header + card grid. */
export function RolesGridSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn('space-y-6', className)} aria-busy="true" aria-live="polite">
      <div className="flex items-center justify-between gap-3">
        <div className="space-y-2">
          <Skeleton className="h-8 w-64 max-w-full" />
          <Skeleton className="h-4 w-72 max-w-full" />
        </div>
        <Skeleton className="h-10 w-32 rounded-lg" />
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <SectionCard key={i} className="flex flex-col space-y-3 p-5">
            <Skeleton className="h-5 w-36" />
            <Skeleton className="h-3.5 w-full" />
            <Skeleton className="h-3.5 w-48" />
            <div className="space-y-1.5 pt-1">
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-40" />
              <Skeleton className="h-3 w-32" />
            </div>
            <div className="flex gap-2 border-t border-gray-100 pt-3">
              <Skeleton className="h-8 flex-1 rounded-lg" />
              <Skeleton className="h-8 flex-1 rounded-lg" />
            </div>
          </SectionCard>
        ))}
      </div>
    </div>
  );
}

/** Settings fields only (page header already rendered). */
export function SettingsFieldsSkeleton({
  rows = 5,
  className,
}: {
  rows?: number;
  className?: string;
}) {
  return (
    <div className={cn('max-w-2xl space-y-4', className)} aria-busy="true" aria-live="polite">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="space-y-1.5">
          <Skeleton className="h-3.5 w-40" />
          <Skeleton className="h-3 w-56 max-w-full" />
          <Skeleton className="h-10 w-full rounded-lg" />
        </div>
      ))}
      <Skeleton className="h-10 w-24 rounded-lg" />
    </div>
  );
}

/** Content locale editor panels (status + hero/SEO/body/publish/revisions). */
export function ContentEditorSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn('space-y-5', className)} aria-busy="true" aria-live="polite">
      <SectionCard className="flex flex-wrap items-center gap-3 px-4 py-3">
        <Skeleton className="h-6 w-20 rounded-full" />
        <Skeleton className="h-4 w-40" />
        <Skeleton className="ml-auto h-4 w-24" />
      </SectionCard>

      {Array.from({ length: 2 }, (_, i) => (
        <SectionCard key={i}>
          <div className="space-y-1 border-b border-gray-100 bg-gray-50 px-4 py-3">
            <Skeleton className="h-4 w-36" />
            <Skeleton className="h-3 w-56 max-w-full" />
          </div>
          <div className="grid gap-4 p-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Skeleton className="h-3.5 w-24" />
              <Skeleton className="h-10 w-full rounded-lg" />
            </div>
            <div className="space-y-1.5">
              <Skeleton className="h-3.5 w-28" />
              <Skeleton className="h-10 w-full rounded-lg" />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Skeleton className="h-3.5 w-32" />
              <Skeleton className="h-10 w-full rounded-lg" />
            </div>
          </div>
        </SectionCard>
      ))}

      <SectionCard>
        <div className="space-y-1 border-b border-gray-100 bg-gray-50 px-4 py-3">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-3 w-48" />
        </div>
        <div className="space-y-3 p-4">
          <Skeleton className="h-40 w-full rounded-lg" />
        </div>
      </SectionCard>

      <SectionCard className="flex flex-wrap gap-2 p-4">
        <Skeleton className="h-10 w-28 rounded-lg" />
        <Skeleton className="h-10 w-28 rounded-lg" />
        <Skeleton className="h-10 w-24 rounded-lg" />
      </SectionCard>

      <SectionCard className="divide-y divide-gray-50">
        <div className="px-4 py-3">
          <Skeleton className="h-4 w-28" />
        </div>
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="flex items-center justify-between gap-3 px-4 py-3">
            <div className="space-y-1.5">
              <Skeleton className="h-3.5 w-48" />
              <Skeleton className="h-3 w-32" />
            </div>
            <Skeleton className="h-8 w-20 rounded-lg" />
          </div>
        ))}
      </SectionCard>
    </div>
  );
}

/** Moderation queue cards mode. */
export function ModerationCardsSkeleton({
  rows = 5,
  className,
}: {
  rows?: number;
  className?: string;
}) {
  return (
    <div className={cn('space-y-3', className)} aria-busy="true" aria-live="polite">
      {Array.from({ length: rows }, (_, i) => (
        <SectionCard key={i} className="p-4">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <Skeleton className="h-14 w-20 shrink-0 rounded-lg" />
                <div className="space-y-1.5">
                  <Skeleton className="h-4 w-44" />
                  <Skeleton className="h-5 w-20 rounded-full" />
                </div>
              </div>
              <Skeleton className="h-3.5 w-56 max-w-full" />
              <div className="flex flex-wrap gap-1.5">
                <Skeleton className="h-5 w-16 rounded-full" />
                <Skeleton className="h-5 w-14 rounded-full" />
                <Skeleton className="h-5 w-20 rounded-full" />
              </div>
              <Skeleton className="h-3 w-64 max-w-full" />
              <Skeleton className="h-3 w-24" />
            </div>
            <div className="flex shrink-0 gap-1">
              <Skeleton className="h-8 w-8 rounded-lg" />
              <Skeleton className="h-8 w-8 rounded-lg" />
              <Skeleton className="h-8 w-8 rounded-lg" />
            </div>
          </div>
        </SectionCard>
      ))}
    </div>
  );
}

export function FormPageSkeleton({
  sections = 3,
  className,
}: {
  sections?: number;
  className?: string;
}) {
  return (
    <div className={cn('mx-auto max-w-2xl space-y-6', className)} aria-busy="true" aria-live="polite">
      <div className="space-y-2">
        <Skeleton className="h-3.5 w-40" />
        <Skeleton className="h-8 w-64 max-w-full" />
        <Skeleton className="h-4 w-80 max-w-full" />
      </div>
      {Array.from({ length: sections }, (_, s) => (
        <SectionCard key={s} className="space-y-4 p-4 sm:p-5">
          <Skeleton className="h-4 w-28" />
          <div className="grid gap-4 sm:grid-cols-2">
            <Skeleton className="h-10 w-full rounded-lg" />
            <Skeleton className="h-10 w-full rounded-lg" />
            <Skeleton className="h-10 w-full rounded-lg sm:col-span-2" />
          </div>
          {s === 1 && <Skeleton className="h-28 w-full rounded-lg" />}
          {s === 2 && (
            <div className="flex flex-wrap gap-2.5">
              {Array.from({ length: 6 }, (_, i) => (
                <Skeleton key={i} className="h-[108px] w-[108px] rounded-xl" />
              ))}
            </div>
          )}
        </SectionCard>
      ))}
      <div className="flex justify-between border-t border-gray-100 pt-4">
        <Skeleton className="h-10 w-24 rounded-lg" />
        <Skeleton className="h-10 w-28 rounded-lg" />
      </div>
    </div>
  );
}

export function AccountFormSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn('mx-auto max-w-2xl space-y-6', className)} aria-busy="true" aria-live="polite">
      <div className="space-y-2">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-4 w-64 max-w-full" />
      </div>
      <SectionCard className="space-y-5 p-5">
        <div className="flex items-center gap-4">
          <SkeletonCircle className="h-14 w-14" />
          <div className="space-y-2">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-3.5 w-28" />
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="space-y-1.5">
              <Skeleton className="h-3 w-16" />
              <Skeleton className="h-10 w-full rounded-lg" />
            </div>
          ))}
        </div>
        <Skeleton className="h-24 w-full rounded-lg" />
        <Skeleton className="h-10 w-28 rounded-lg" />
      </SectionCard>
      <SectionCard className="space-y-4 p-5">
        <Skeleton className="h-5 w-36" />
        <Skeleton className="h-10 w-full rounded-lg" />
        <Skeleton className="h-10 w-full rounded-lg" />
        <Skeleton className="h-10 w-full rounded-lg" />
        <Skeleton className="h-10 w-32 rounded-lg" />
      </SectionCard>
    </div>
  );
}

export function InquiriesLayoutSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn('space-y-4', className)} aria-busy="true" aria-live="polite">
      <FilterBarSkeleton />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,20rem)_1fr]">
        <SectionCard>
          {Array.from({ length: 6 }, (_, i) => (
            <div
              key={i}
              className="flex gap-3 border-b border-gray-50 px-3 py-3 last:border-0"
            >
              <Skeleton className="h-12 w-12 shrink-0 rounded-lg" />
              <div className="min-w-0 flex-1 space-y-1.5">
                <Skeleton className="h-3.5 w-28" />
                <Skeleton className="h-3 w-full" />
                <Skeleton className="h-3 w-16" />
              </div>
            </div>
          ))}
        </SectionCard>
        <ChatPanelSkeleton />
      </div>
    </div>
  );
}

export function ChatPanelSkeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'flex h-[18rem] max-h-[50vh] flex-col overflow-hidden rounded-xl border border-gray-100 bg-white shadow-card',
        className,
      )}
      aria-busy="true"
    >
      <div className="flex items-center gap-3 border-b border-gray-100 px-4 py-3">
        <SkeletonCircle className="h-9 w-9" />
        <div className="min-w-0 flex-1 space-y-1.5">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-3 w-24" />
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-3 overflow-hidden p-4">
        <Skeleton className="h-10 w-[70%] self-start rounded-2xl" />
        <Skeleton className="h-10 w-[55%] self-end rounded-2xl" />
        <Skeleton className="h-14 w-[65%] self-start rounded-2xl" />
        <Skeleton className="h-10 w-[48%] self-end rounded-2xl" />
      </div>
      <div className="border-t border-gray-100 p-3">
        <Skeleton className="h-11 w-full rounded-xl" />
      </div>
    </div>
  );
}

export function ChipGridSkeleton({
  count = 12,
  className,
}: {
  count?: number;
  className?: string;
}) {
  return (
    <div
      className={cn('grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6', className)}
      aria-busy="true"
      aria-live="polite"
    >
      {Array.from({ length: count }, (_, i) => (
        <Skeleton key={i} className="h-11 w-full rounded-xl" />
      ))}
    </div>
  );
}

export function SpecFieldsSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn('space-y-5 sm:col-span-2', className)} aria-busy="true">
      <div className="space-y-2">
        <Skeleton className="h-4 w-20" />
        <div className="flex flex-wrap gap-2">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-10 w-24 rounded-full" />
          ))}
        </div>
      </div>
      <div className="space-y-2">
        <Skeleton className="h-4 w-28" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-[88px] w-full rounded-2xl" />
          ))}
        </div>
      </div>
    </div>
  );
}

export function SalonVerificationSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn('mx-auto max-w-3xl space-y-6', className)} aria-busy="true" aria-live="polite">
      <div className="space-y-2">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-4 w-80 max-w-full" />
      </div>
      <SectionCard className="space-y-4 p-5">
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-32 w-full rounded-xl" />
        <div className="grid gap-4 sm:grid-cols-2">
          <Skeleton className="h-10 w-full rounded-lg" />
          <Skeleton className="h-10 w-full rounded-lg" />
        </div>
      </SectionCard>
      <SectionCard className="space-y-4 p-5">
        <Skeleton className="h-5 w-32" />
        <SkeletonText lines={4} />
        <div className="flex gap-3">
          <Skeleton className="h-10 w-28 rounded-lg" />
          <Skeleton className="h-10 w-32 rounded-lg" />
        </div>
      </SectionCard>
    </div>
  );
}

export function AuthCardSkeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn('mx-auto w-full max-w-md space-y-5 rounded-2xl border border-gray-100 bg-white p-6 shadow-card sm:p-8', className)}
      aria-busy="true"
      aria-live="polite"
    >
      <div className="space-y-2 text-center">
        <Skeleton className="mx-auto h-7 w-40" />
        <Skeleton className="mx-auto h-4 w-56 max-w-full" />
      </div>
      <Skeleton className="h-10 w-full rounded-lg" />
      <Skeleton className="h-10 w-full rounded-lg" />
      <Skeleton className="h-11 w-full rounded-lg" />
      <Skeleton className="mx-auto h-3.5 w-48" />
    </div>
  );
}
