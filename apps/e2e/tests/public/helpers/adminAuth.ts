import fs from 'node:fs';
import path from 'node:path';
import type { Page } from '@playwright/test';

/** Reads CARS_ADMIN_EMAIL/CARS_ADMIN_PASSWORD straight out of the repo's .env.local — the
 * same real local admin account every other QA script in this repo already uses (see
 * scripts/qa-dealer-importer-e2e.py). No dotenv dependency needed for two lines. */
function readLocalEnvAdminCreds(): { email: string; password: string } {
  const envPath = path.resolve(__dirname, '../../../../../.env.local');
  const raw = fs.readFileSync(envPath, 'utf-8');
  const email = /^CARS_ADMIN_EMAIL=(.*)$/m.exec(raw)?.[1]?.trim();
  const password = /^CARS_ADMIN_PASSWORD=(.*)$/m.exec(raw)?.[1]?.trim();
  if (!email || !password) {
    throw new Error('Set CARS_ADMIN_EMAIL / CARS_ADMIN_PASSWORD in .env.local (repo root).');
  }
  return { email, password };
}

/** Logs into the admin SPA purely over the API (cookies land in `page`'s context), matching
 * the pattern in tests/admin/vehicle-catalog-crud.spec.ts but against the real local admin
 * account instead of a fresh-database bootstrap superadmin. */
export async function loginAsAdmin(page: Page): Promise<void> {
  const { email, password } = readLocalEnvAdminCreds();
  const csrfRes = await page.request.get('/api/auth/csrf');
  const { headerName, token } = await csrfRes.json();
  const res = await page.request.post('/api/auth/login', {
    headers: { [headerName]: token },
    data: { email, password },
  });
  if (!res.ok()) {
    throw new Error(`Admin login failed (${res.status()}): ${await res.text()}`);
  }
}
