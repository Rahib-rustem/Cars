import { test, type Page, type CDPSession } from '@playwright/test';
import fs from 'node:fs';
import { authenticateBuyer } from '../helpers/auth';

/**
 * API request audit — NOT part of the regular suite (runs only with API_AUDIT=1).
 *
 * For every page, per role, records each /api/ request the browser makes: method + URL, status,
 * transferred bytes, duration and the app call site that issued it (CDP initiator stack). Two
 * requests with the same URL from the SAME call site are React StrictMode's dev-only double
 * effect; from DIFFERENT call sites they are a real duplicate. Output: API_AUDIT_OUT (JSON).
 *
 *   API_AUDIT=1 API_AUDIT_OUT=/tmp/audit.json E2E_PUBLIC_URL=http://localhost:3000 \
 *     npx playwright test tests/public/audit/api-audit.spec.ts
 */
test.skip(!process.env.API_AUDIT, 'audit runs only with API_AUDIT=1');

type Req = {
  page: string; role: string; method: string; url: string; status?: number;
  bytes?: number; ms?: number; site: string; t: number;
};
const records: Req[] = [];

function callSite(initiator: any): string {
  const frames: any[] = initiator?.stack?.callFrames ?? [];
  let stack = initiator?.stack;
  while (stack?.parent) {
    stack = stack.parent;
    frames.push(...(stack.callFrames ?? []));
  }
  const app = frames
    .filter((f) => /\/src\//.test(f.url) && !/node_modules|libs\/api|services\/|Api\.ts/.test(f.url))
    .slice(0, 2)
    .map((f) => `${f.functionName || '(anon)'}@${f.url.replace(/^.*\/src\//, '').replace(/\?.*$/, '')}:${f.lineNumber + 1}`);
  return app.join(' < ') || initiator?.type || 'other';
}

async function attach(page: Page, role: string, current: () => string): Promise<CDPSession> {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Network.enable');
  // axios sends from a promise chain: without async stacks every initiator is just the XHR shim
  await cdp.send('Debugger.enable');
  await cdp.send('Debugger.setAsyncCallStackDepth', { maxDepth: 32 });
  const open = new Map<string, Req>();
  cdp.on('Network.requestWillBeSent', (e: any) => {
    const u = new URL(e.request.url);
    if (!u.pathname.startsWith('/api/')) return;
    const r: Req = {
      page: current(), role, method: e.request.method, url: `${u.pathname}${u.search}`,
      site: callSite(e.initiator), t: e.timestamp,
    };
    open.set(e.requestId, r);
    records.push(r);
  });
  cdp.on('Network.responseReceived', (e: any) => {
    const r = open.get(e.requestId);
    if (r) r.status = e.response.status;
  });
  cdp.on('Network.loadingFinished', (e: any) => {
    const r = open.get(e.requestId);
    if (r) {
      r.bytes = e.encodedDataLength;
      r.ms = Math.round((e.timestamp - r.t) * 1000);
      open.delete(e.requestId);
    }
  });
  return cdp;
}

async function loginAs(page: Page, phone: string): Promise<void> {
  const csrf = async () => {
    const { headerName, token } = await (await page.request.get('/api/auth/csrf')).json();
    return { [headerName]: token };
  };
  const send = await page.request.post('/api/auth/otp/send', { headers: await csrf(), data: { phone } });
  const { code } = await send.json();
  const auth = await (await page.request.post('/api/auth/otp/verify', { headers: await csrf(), data: { phone, code } })).json();
  await page.addInitScript(({ user }) => window.localStorage.setItem('auth_user', JSON.stringify(user)), {
    user: { id: auth.userId, email: auth.email, firstName: auth.firstName, lastName: auth.lastName,
      phone: auth.phone ?? null, role: auth.role, dealerId: auth.dealerId ?? null },
  });
}

async function visit(page: Page, path: string, set: (p: string) => void, settleMs = 5000) {
  set(path);
  await page.goto(path, { waitUntil: 'load', timeout: 120_000 }).catch(() => {});
  await page.waitForTimeout(settleMs);
}

const LISTING = process.env.API_AUDIT_LISTING ?? '/elanlar/154-kia-sorento-2012';
const DEALER = process.env.API_AUDIT_DEALER ?? '/avtosalonlar/test-avtosalon-gold-cars-777';
const PUBLIC = ['/', '/elanlar', LISTING, '/avtosalonlar', DEALER, '/sehifeler/gomruk-kalkulyatoru', '/axtaris', '/login'];

test.describe.configure({ mode: 'serial' });

test('anonymous', async ({ page }) => {
  test.setTimeout(900_000);
  let current = '';
  await attach(page, 'anonymous', () => current);
  for (const p of PUBLIC) await visit(page, p, (x) => (current = x));
  // filter interaction: pick a make on the catalog page
  current = '/elanlar (marka seçimi)';
  await page.goto('/elanlar').catch(() => {});
  await page.waitForTimeout(3000);
});

test('buyer', async ({ page }) => {
  test.setTimeout(900_000);
  await authenticateBuyer(page);
  let current = '';
  await attach(page, 'buyer', () => current);
  for (const p of ['/', '/elanlar', LISTING, '/account', '/account/favorites', '/account/profile',
    '/account/inquiries', '/elanlar/yarat']) {
    await visit(page, p, (x) => (current = x));
  }
});

/** The reload in the 2026-10-23 screenshot: access token gone (expired), refresh token alive. */
test('buyer, expired access token', async ({ page, context }) => {
  test.setTimeout(900_000);
  await authenticateBuyer(page);
  await page.goto('/', { waitUntil: 'load' }).catch(() => {});
  await page.waitForTimeout(3000);
  const cookies = await context.cookies();
  await context.clearCookies();
  await context.addCookies(cookies.filter((c) => c.name !== 'ACCESS_TOKEN'));
  let current = '';
  await attach(page, 'buyer-expired', () => current);
  for (const p of ['/', '/elanlar']) {
    await visit(page, p, (x) => (current = x));
    const again = await context.cookies();
    await context.clearCookies();
    await context.addCookies(again.filter((c) => c.name !== 'ACCESS_TOKEN'));
  }
});

test('dealer', async ({ page }) => {
  test.setTimeout(900_000);
  await loginAs(page, process.env.API_AUDIT_DEALER_PHONE ?? '+994700001000');
  let current = '';
  await attach(page, 'dealer', () => current);
  for (const p of ['/', '/dashboard', '/dashboard/listings', '/dashboard/inquiries', '/dashboard/account',
    '/dashboard/create']) {
    await visit(page, p, (x) => (current = x));
  }
});

test.afterAll(() => {
  const out = process.env.API_AUDIT_OUT ?? 'test-results/api-audit.json';
  fs.writeFileSync(out, JSON.stringify(records, null, 1));
  console.log(`api-audit: ${records.length} requests → ${out}`);
});
