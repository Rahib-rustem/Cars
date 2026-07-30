'use client';

import { useEffect } from 'react';
import { Navbar } from '@/shared/components/layouts/Navbar';
import { useI18n } from '@/shared/contexts/I18nContext';
import { ErrorView } from '@/modules/info/views/ErrorView';

/**
 * Route-level error boundary — catches render/data errors anywhere under this segment.
 * Must be a Client Component (React error boundaries require it, and `reset` is only
 * meaningful client-side), which rules out reusing the shared `Footer`: it's an async
 * Server Component that reads request headers/cookies for translations and the SEO hub
 * mesh, and a 'use client' entry point can't pull that in. Navbar is already client-safe
 * (uses the useI18n context hook), so only the footer needs a minimal stand-in here.
 */
export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const { t } = useI18n();

  useEffect(() => {
    // No error-reporting service wired up yet — this at least keeps the digest greppable
    // in server/browser logs. Swap for a real reporting call (Sentry, etc.) when one exists.
    console.error(error);
  }, [error]);

  return (
    <>
      <Navbar />
      <main className="flex-1">
        {process.env.NODE_ENV === 'production' ? (
          <ErrorView reset={reset} digest={error.digest} />
        ) : (
          // Dev: skip the friendly copy and show the raw error — Next's own dev overlay
          // already covers this on top, but this stays visible once that's dismissed.
          <pre className="overflow-auto whitespace-pre-wrap p-6 font-mono text-sm text-red-700">
            {error.stack ?? error.message}
          </pre>
        )}
      </main>
      <footer className="border-t border-gray-100 bg-white py-6 text-center text-xs text-gray-400">
        {t('footer.copyright', { year: String(new Date().getFullYear()) })}
      </footer>
    </>
  );
}
