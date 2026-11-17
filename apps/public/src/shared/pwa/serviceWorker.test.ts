// @vitest-environment node
import { createRequire } from 'node:module';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';

// public/sw.js is plain JS served as is; it exports its rules for this test (docs/PWA.md)
const sw = createRequire(import.meta.url)(path.resolve(__dirname, '../../../public/sw.js')) as {
  strategyFor: (url: URL, method: string, mode: string, origin: string) => string;
  networkFirstPage: (request: Request) => Promise<Response>;
  PRECACHE: string[];
  OFFLINE_URL: string;
};
const ORIGIN = 'https://avtoline.az';
const s = (p: string, mode = 'cors', method = 'GET', origin = ORIGIN) => sw.strategyFor(new URL(p, origin), method, mode, ORIGIN);

describe('service worker routing', () => {
  it('listings are never cached: pages go to the network, their API and photos are untouched', () => {
    expect(s('/elanlar', 'navigate')).toBe('navigate');
    expect(s('/elanlar/toyota-camry-2020-123', 'navigate')).toBe('navigate');
    expect(s('/avtosalonlar/baku-motors', 'navigate')).toBe('navigate');
    expect(s('/api/cars?page=0')).toBe('bypass');
    expect(s('/api/cars/123')).toBe('bypass');
    expect(s('/_next/image?url=https%3A%2F%2Fmedia.avtoline.az%2Fx.jpg&w=640&q=75')).toBe('bypass');
    expect(s('/media/files/1/photos/a.jpg')).toBe('bypass');
    expect(s('https://media.avtoline.az/uploads/1/photos/a.jpg', 'no-cors', 'GET', 'https://media.avtoline.az')).toBe('bypass');
  });

  it('private and write traffic is never touched', () => {
    expect(s('/dashboard/listings', 'navigate')).toBe('bypass');
    expect(s('/account', 'navigate')).toBe('bypass');
    expect(s('/login', 'navigate')).toBe('bypass');
    expect(s('/api/auth/me')).toBe('bypass');
    expect(s('/elanlar', 'navigate', 'POST')).toBe('bypass');
    expect(s('/sw.js')).toBe('bypass');
  });

  it('hashed build files are cache-first, the site\'s own icons stale-while-revalidate', () => {
    expect(s('/_next/static/chunks/app/layout-abc123.js')).toBe('static');
    expect(s('/_next/static/css/abc.css')).toBe('static');
    expect(s('/favicon.svg')).toBe('image');
    expect(s('/logo-512x512.png')).toBe('image');
  });

  it('precaches the offline page and its icon only — no listing, no page', () => {
    expect(sw.PRECACHE).toEqual(['/offline', '/favicon.svg', '/favicon-192x192.png']);
  });
});

describe('page requests', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('online: the network answer as is, nothing stored', async () => {
    const open = vi.fn();
    vi.stubGlobal('caches', { open, match: vi.fn() });
    vi.stubGlobal('fetch', vi.fn(async () => new Response('live page')));
    const res = await sw.networkFirstPage(new Request(`${ORIGIN}/elanlar`));
    expect(await res.text()).toBe('live page');
    expect(open).not.toHaveBeenCalled();
  });

  it('offline: the precached offline page', async () => {
    const match = vi.fn(async (u: string) => (u === sw.OFFLINE_URL ? new Response('offline page') : undefined));
    vi.stubGlobal('caches', { open: vi.fn(), match });
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('Failed to fetch'); }));
    const res = await sw.networkFirstPage(new Request(`${ORIGIN}/elanlar/x-1`));
    expect(await res.text()).toBe('offline page');
  });
});
