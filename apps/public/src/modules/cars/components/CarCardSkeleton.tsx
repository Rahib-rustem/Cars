import type { CSSProperties } from 'react';
import { Skeleton } from '@cars/ui/components';
import { cn } from '@cars/ui';

interface CarCardSkeletonProps {
  className?: string;
  style?: CSSProperties;
}

/** Card-shaped placeholder matching CarCard proportions. */
export function CarCardSkeleton({ className, style }: CarCardSkeletonProps) {
  return (
    <div
      className={cn(
        'overflow-hidden rounded-xl border border-gray-100 bg-white shadow-card',
        className,
      )}
      style={style}
      aria-hidden
    >
      <div className="relative aspect-[4/3] bg-gray-100">
        <Skeleton className="absolute inset-0 rounded-none" />
        <Skeleton className="absolute left-2 top-2 h-6 w-14 rounded-md" />
        <Skeleton className="absolute right-2 top-2 h-8 w-8 rounded-full" />
      </div>

      <div className="space-y-3 p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton className="h-5 w-[75%]" />
            <Skeleton className="h-4 w-12" />
          </div>
          <div className="shrink-0 space-y-1.5 text-right">
            <Skeleton className="ml-auto h-6 w-[4.5rem]" />
            <Skeleton className="ml-auto h-3 w-10" />
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Skeleton className="h-3 w-16" />
          <Skeleton className="h-3 w-2" />
          <Skeleton className="h-3 w-14" />
          <Skeleton className="h-3 w-2" />
          <Skeleton className="h-3 w-20" />
        </div>

        <div className="flex items-center justify-between border-t border-gray-50 pt-3">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-5 w-14 rounded-full" />
        </div>
      </div>
    </div>
  );
}
