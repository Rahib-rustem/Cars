'use client';

import { useEffect } from 'react';

/**
 * Registers /sw.js (docs/PWA.md) in production builds only. In dev a worker would serve stale
 * chunks across recompiles, so any one left from a production run on this origin is removed.
 */
export function ServiceWorkerRegistration() {
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    if (process.env.NODE_ENV !== 'production') {
      navigator.serviceWorker
        .getRegistrations()
        .then((regs) => Promise.all(regs.map((r) => r.unregister())))
        .catch((err) => console.warn('[pwa] could not remove a dev service worker', err));
      return;
    }
    const register = () => {
      navigator.serviceWorker
        .register('/sw.js', { scope: '/', updateViaCache: 'none' })
        .catch((err) => console.error('[pwa] service worker registration failed', err));
    };
    if (document.readyState === 'complete') register();
    else window.addEventListener('load', register, { once: true });
  }, []);
  return null;
}
