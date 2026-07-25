'use client';

import { useEffect } from 'react';

const RELOAD_KEY = 'avtoline:chunk-reload';

function isChunkLoadFailure(message: string): boolean {
  return /Loading chunk [\w/-]+ failed|ChunkLoadError/i.test(message);
}

/** Stale webpack chunks after HMR often surface as SyntaxError on layout/page chunks. */
function isStaleChunkSyntaxError(event: ErrorEvent): boolean {
  const isSyntax =
    event.error instanceof SyntaxError ||
    /SyntaxError|Invalid or unexpected token/i.test(event.message ?? '');
  if (!isSyntax) return false;

  const src = `${event.filename ?? ''} ${event.message ?? ''}`;
  return (
    /\/_next\/static\//.test(src) ||
    /(?:^|[\s(/])(?:app[_-])?layout\.js\b/i.test(src) ||
    /(?:^|[\s(/])(?:app[_-])?page\.js\b/i.test(src) ||
    /_app-pages-browser_/i.test(src)
  );
}

/**
 * Dev / deploy race: browser requests a chunk while Next is still compiling
 * (or after a new deploy invalidated hashes). One automatic reload recovers.
 */
export function ChunkLoadRecovery() {
  useEffect(() => {
    const reloadOnce = () => {
      try {
        if (sessionStorage.getItem(RELOAD_KEY) === '1') return;
        sessionStorage.setItem(RELOAD_KEY, '1');
      } catch {
        return;
      }
      window.location.reload();
    };

    const onError = (event: ErrorEvent) => {
      if (isChunkLoadFailure(event.message ?? '') || isStaleChunkSyntaxError(event)) {
        reloadOnce();
      }
    };

    const onRejection = (event: PromiseRejectionEvent) => {
      const reason = event.reason;
      const msg =
        typeof reason === 'string'
          ? reason
          : reason instanceof Error
            ? reason.message
            : String(reason?.message ?? reason ?? '');
      if (!isChunkLoadFailure(msg)) return;
      event.preventDefault();
      reloadOnce();
    };

    window.addEventListener('error', onError);
    window.addEventListener('unhandledrejection', onRejection);

    // Clear retry flag only after the page has stayed healthy briefly.
    const clearTimer = window.setTimeout(() => {
      try {
        sessionStorage.removeItem(RELOAD_KEY);
      } catch {
        /* ignore */
      }
    }, 3000);

    return () => {
      window.clearTimeout(clearTimer);
      window.removeEventListener('error', onError);
      window.removeEventListener('unhandledrejection', onRejection);
    };
  }, []);

  return null;
}
