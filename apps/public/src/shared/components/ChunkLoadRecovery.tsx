'use client';

import { useEffect } from 'react';

const RELOAD_KEY = 'avtoline:chunk-reload';

function isChunkLoadFailure(message: string): boolean {
  return /Loading chunk [\w/-]+ failed|ChunkLoadError/i.test(message);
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
      if (isChunkLoadFailure(event.message ?? '')) reloadOnce();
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
