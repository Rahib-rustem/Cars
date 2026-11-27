import { request, type APIRequestContext } from '@playwright/test';

/** The e2e-suite admin — bootstrapped on a fresh stand (scripts/e2e/stack.sh), logged in after. */
export const E2E_ADMIN = { email: 'e2e-admin@example.com', password: 'E2eTestPassword123!' };

const BASE = process.env.E2E_PUBLIC_URL ?? 'http://localhost:3000';

async function csrf(ctx: APIRequestContext): Promise<Record<string, string>> {
  const { headerName, token } = await (await ctx.get('/api/auth/csrf')).json();
  return { [headerName]: token };
}

/** A logged-in admin API session, isolated from the page under test (its own cookie jar). */
export async function adminApi(): Promise<APIRequestContext> {
  const ctx = await request.newContext({ baseURL: BASE });
  const { registrationAllowed } = await (await ctx.get('/api/auth/admin/setup-status')).json();
  if (registrationAllowed) {
    const res = await ctx.post('/api/auth/admin/register', {
      headers: await csrf(ctx),
      data: { firstName: 'E2E', lastName: 'Admin', ...E2E_ADMIN, phone: `+99450${Math.floor(1000000 + Math.random() * 8999999)}` },
    });
    if (!res.ok()) throw new Error(`admin bootstrap failed (${res.status()}): ${await res.text()}`);
  } else {
    const res = await ctx.post('/api/auth/login', { headers: await csrf(ctx), data: E2E_ADMIN });
    if (!res.ok()) {
      throw new Error(`admin login failed (${res.status()}) — run against the e2e stand (scripts/e2e/stack.sh up): ${await res.text()}`);
    }
  }
  return ctx;
}

export async function approveListing(admin: APIRequestContext, carId: number): Promise<void> {
  const res = await admin.patch(`/api/admin/cars/${carId}/approve`, { headers: await csrf(admin) });
  if (!res.ok()) throw new Error(`approve ${carId} failed (${res.status()}): ${await res.text()}`);
}

export async function rejectListing(admin: APIRequestContext, carId: number, reason: string): Promise<void> {
  const res = await admin.patch(`/api/admin/cars/${carId}/reject`, { headers: await csrf(admin), data: { reason } });
  if (!res.ok()) throw new Error(`reject ${carId} failed (${res.status()}): ${await res.text()}`);
}

/** Signs the e2e admin into `page`'s own context (the admin SPA reads the session cookies on boot). */
export async function signInAdmin(page: import('@playwright/test').Page): Promise<void> {
  const { registrationAllowed } = await (await page.request.get('/api/auth/admin/setup-status')).json();
  const res = registrationAllowed
    ? await page.request.post('/api/auth/admin/register', {
      headers: await csrf(page.request),
      data: { firstName: 'E2E', lastName: 'Admin', ...E2E_ADMIN, phone: `+99450${Math.floor(1000000 + Math.random() * 8999999)}` },
    })
    : await page.request.post('/api/auth/login', { headers: await csrf(page.request), data: E2E_ADMIN });
  if (!res.ok()) throw new Error(`admin sign-in failed (${res.status()}): ${await res.text()}`);
}
