import type { CSSProperties } from 'react';
import { Skeleton } from '@cars/ui/components';
import { cn } from '@cars/ui';

interface CarCardSkeletonProps {
  className?: string;
  style?: CSSProperties;
}

/** Compact card placeholder matching CarCard proportions. */
export function CarCardSkeleton({ className, style }: CarCardSkeletonProps) {
  return (
    <div
      className={cn(
        'flex h-full flex-col overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm',
        className,
      )}
      style={style}
      aria-hidden
    >
      <div className="relative aspect-[3/2] shrink-0 bg-gray-100">
        <Skeleton className="absolute inset-0 rounded-none" />
        <Skeleton className="absolute left-2 top-2 h-6 w-6 rounded-full" />
        <Skeleton className="absolute right-2 top-2 h-7 w-7 rounded-full" />
      </div>

      <div className="flex flex-1 flex-col px-2.5 py-2">
        <Skeleton className="h-5 w-[50%]" />
        <Skeleton className="mt-1 h-4 w-[75%]" />
        <Skeleton className="mt-1.5 h-3 w-[90%]" />
        <Skeleton className="mt-2 h-3 w-[40%]" />
      </div>
    </div>
  );
}
