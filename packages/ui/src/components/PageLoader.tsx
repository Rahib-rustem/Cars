import { cn } from '../cn';
import { AuthCardSkeleton, PageSkeleton } from './skeletons';

interface PageLoaderProps {
  /** @deprecated Ignored — content uses skeleton UI instead of spinner text. */
  text?: string;
  className?: string;
  /**
   * 'auth' renders the small login-form-shaped card — use it only for genuine pre-login/
   * auth-form contexts (the /login, /register routes). Every other full-screen use (route
   * code-splitting Suspense, permission-check gates, session bootstrap) should stay 'generic':
   * showing a login-shaped skeleton right after a successful login — while the next module's
   * JS chunk is still downloading — read as a broken flash back to a login form. Default is
   * 'generic' specifically so call sites don't have to opt out of the wrong shape one by one.
   */
  variant?: 'auth' | 'generic';
}

/**
 * Full-area loading placeholder.
 * Renders a professional page skeleton (no spinner).
 */
export function PageLoader({ className, variant = 'generic' }: PageLoaderProps) {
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
        {variant === 'auth' ? (
          <AuthCardSkeleton className="my-auto" />
        ) : (
          <PageSkeleton className="my-auto" />
        )}
      </div>
    );
  }

  return <PageSkeleton className={cn('px-4', className)} />;
}
