import { cn } from '../cn';
import { AuthCardSkeleton, PageSkeleton } from './skeletons';

interface PageLoaderProps {
  /** @deprecated Ignored — content uses skeleton UI instead of spinner text. */
  text?: string;
  className?: string;
}

/**
 * Full-area loading placeholder.
 * Renders a professional page skeleton (no spinner).
 */
export function PageLoader({ className }: PageLoaderProps) {
  const fullScreen =
    Boolean(className?.includes('h-screen')) ||
    Boolean(className?.includes('min-h-screen'));

  if (fullScreen) {
    return (
      <div
        className={cn(
          'flex items-start justify-center overflow-y-auto bg-gray-50 px-4 py-10',
          className,
        )}
        aria-busy="true"
        aria-live="polite"
      >
        <AuthCardSkeleton className="my-auto" />
      </div>
    );
  }

  return <PageSkeleton className={cn('px-4', className)} />;
}
