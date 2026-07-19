import { cn } from '../cn';

export interface SkeletonProps {
  className?: string;
}

/** Soft shimmer placeholder — never use Spinner for content loading. */
export function Skeleton({ className }: SkeletonProps) {
  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-md bg-gray-200/90',
        'after:absolute after:inset-0 after:animate-shimmer',
        'after:bg-gradient-to-r after:from-transparent after:via-white/60 after:to-transparent',
        className,
      )}
      role="presentation"
      aria-hidden
    />
  );
}

/** Compact text-line placeholder. */
export function SkeletonText({
  className,
  lines = 1,
}: {
  className?: string;
  lines?: number;
}) {
  if (lines <= 1) {
    return <Skeleton className={cn('h-3.5 w-full', className)} />;
  }
  return (
    <div className={cn('space-y-2', className)} aria-hidden>
      {Array.from({ length: lines }, (_, i) => (
        <Skeleton
          key={i}
          className={cn('h-3.5', i === lines - 1 ? 'w-[68%]' : 'w-full')}
        />
      ))}
    </div>
  );
}

export function SkeletonCircle({ className }: SkeletonProps) {
  return <Skeleton className={cn('h-10 w-10 shrink-0 rounded-full', className)} />;
}
