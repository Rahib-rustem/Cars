import type { CSSProperties } from 'react';
import { Skeleton } from '@cars/ui/components';
import { cn } from '@cars/ui';

interface CarCardSkeletonProps {
  className?: string;
  style?: CSSProperties;
}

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
      <Skeleton className="aspect-[4/3] w-full rounded-none rounded-t-xl" />
      <div className="space-y-3 p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 space-y-2">
            <Skeleton className="h-5 w-3/4" />
            <Skeleton className="h-4 w-1/3" />
          </div>
          <Skeleton className="h-6 w-20 shrink-0" />
        </div>
        <Skeleton className="h-3 w-2/3" />
        <div className="flex items-center justify-between border-t border-gray-50 pt-3">
          <Skeleton className="h-3 w-1/2" />
          <Skeleton className="h-3 w-12" />
        </div>
      </div>
    </div>
  );
}
