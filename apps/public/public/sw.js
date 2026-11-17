/*
 * Avtoline service worker (docs/PWA.md, 2026-11-17).
 * Plain JS on purpose: no build step, no library, every rule readable here.
 *
 * - Pages are always fetched from the network (fresh listings, SEO, signed-in state). Only when
 *   the network fails does the visitor get the precached offline page.
 * - Hashed build files (/_next/static) are immutable: cache first.
 * - The site's own static images (icons, logo, files under /public): stale-while-revalidate, capped.
 * - Never touched: listings in any form — their pages, /api, and listing photos (/_next/image and the
 *   media host) always come from the network, so the worker can never show an old price, a sold car
 *   or a removed photo. Also never: anything not GET, other origins, the cabinet, account, login.
 */
const VERSION = '2026-11-17.1';
const STATIC_CACHE = `avtoline-static-${VERSION}`;
const IMAGE_CACHE = `avtoline-images-${VERSION}`;
const OFFLINE_URL = '/offline';
const PRECACHE = [OFFLINE_URL, '/favicon.svg', '/favicon-192x192.png'];
const IMAGE_CACHE_MAX = 60;

// /media/ is where listing photos live when media is stored locally (dev, stand)
const BYPASS_PREFIXES = ['/api/', '/media/', '/dashboard', '/account', '/login', '/_next/webpack-hmr', '/sw.js'];
const IMAGE_EXT = /\.(?:png|jpe?g|webp|avif|gif|svg|ico)$/i;

/** Which handling a request gets: 'navigate' | 'static' | 'image' | 'bypass'. */
function strategyFor(url, method, mode, ownOrigin) {
  if (method !== 'GET') return 'bypass';
  if (url.origin !== ownOrigin) return 'bypass';
  const path = url.pathname;
  if (BYPASS_PREFIXES.some((p) => path === p || path.startsWith(p))) return 'bypass';
  if (mode === 'navigate') return 'navigate';
  if (path.startsWith('/_next/static/')) return 'static';
  if (path.startsWith('/_next/image')) return 'bypass'; // listing photos: never cached here
  if (IMAGE_EXT.test(path)) return 'image';
  return 'bypass';
}

async function trim(cacheName, max) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  for (let i = 0; i < keys.length - max; i += 1) await cache.delete(keys[i]);
}

async function networkFirstPage(request) {
  try {
    return await fetch(request);
  } catch (err) {
    const offline = await caches.match(OFFLINE_URL);
    if (offline) return offline;
    throw err;
  }
}

async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) {
    const cache = await caches.open(STATIC_CACHE);
    await cache.put(request, response.clone());
  }
  return response;
}

async function staleWhileRevalidate(request, event) {
  const cache = await caches.open(IMAGE_CACHE);
  const cached = await cache.match(request);
  const refresh = fetch(request)
    .then(async (response) => {
      if (response.ok) {
        await cache.put(request, response.clone());
        await trim(IMAGE_CACHE, IMAGE_CACHE_MAX);
      }
      return response;
    })
    .catch((err) => {
      if (!cached) throw err;
      return cached;
    });
  if (cached) {
    event.waitUntil(refresh.catch(() => undefined));
    return cached;
  }
  return refresh;
}

if (typeof self !== 'undefined' && typeof self.addEventListener === 'function' && typeof caches !== 'undefined') {
  self.addEventListener('install', (event) => {
    event.waitUntil(
      caches
        .open(STATIC_CACHE)
        // `reload` so a stale HTTP-cached copy of the offline page is never precached
        .then((cache) => cache.addAll(PRECACHE.map((u) => new Request(u, { cache: 'reload' }))))
        .then(() => self.skipWaiting()),
    );
  });

  self.addEventListener('activate', (event) => {
    event.waitUntil(
      caches
        .keys()
        .then((names) =>
          Promise.all(
            names
              .filter((n) => n.startsWith('avtoline-') && n !== STATIC_CACHE && n !== IMAGE_CACHE)
              .map((n) => caches.delete(n)),
          ),
        )
        .then(() => self.clients.claim()),
    );
  });

  self.addEventListener('fetch', (event) => {
    const { request } = event;
    const strategy = strategyFor(new URL(request.url), request.method, request.mode, self.location.origin);
    if (strategy === 'navigate') event.respondWith(networkFirstPage(request));
    else if (strategy === 'static') event.respondWith(cacheFirst(request));
    else if (strategy === 'image') event.respondWith(staleWhileRevalidate(request, event));
  });
}

if (typeof module !== 'undefined') module.exports = { strategyFor, networkFirstPage, VERSION, PRECACHE, OFFLINE_URL };
