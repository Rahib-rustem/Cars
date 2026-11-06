import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { test as setup } from '@playwright/test';
import { authenticateAs } from '../public/helpers/realBusinessFlow';

/**
 * Dealer suite setup — docs/flows/dealer-{analytics,import,inquiries,team,seo}/CASES.md (e2e rows).
 * 1. Puts the stand's test dealer back to its known state (scripts/seed/test-dealer.py — deletes and
 *    recreates only the seed accounts' rows).
 * 2. Signs the owner, manager and staff in ONCE and saves each session: the backend allows 3 OTP
 *    codes per number per 10 min, so specs reuse these instead of logging in again.
 *
 * Stand: E2E_PG_CONTAINER (default cars-e2e-postgres), E2E_UPLOADS (default <repo>/.e2e-stack/uploads),
 * E2E_MEDIA_BASE (default http://localhost:18080/media/files) — scripts/e2e/stack.sh.
 */
const repoRoot = path.resolve(__dirname, '../../../..');
export const AUTH_DIR = path.resolve(__dirname, '../../.auth');
export const DEALER = {
  owner: '+994500000101',
  manager: '+994500000102',
  staff: '+994500000103',
  slug: 'avtoline-test-motors',
} as const;

setup('seed the test dealer and sign its team in', async ({ browser }) => {
  setup.setTimeout(180_000);
  execFileSync('python3', [
    path.join(repoRoot, 'scripts/seed/test-dealer.py'),
    '--container', process.env.E2E_PG_CONTAINER ?? 'cars-e2e-postgres',
    '--uploads', process.env.E2E_UPLOADS ?? path.join(repoRoot, '.e2e-stack/uploads'),
    '--media-base', process.env.E2E_MEDIA_BASE ?? 'http://localhost:18080/media/files',
  ], { stdio: 'inherit' });

  fs.mkdirSync(AUTH_DIR, { recursive: true });
  for (const role of ['owner', 'manager', 'staff'] as const) {
    const file = path.join(AUTH_DIR, `${role}.json`);
    // The seed keeps its accounts, so a session saved by the previous run is still good — reuse it
    // (a refresh cookie renews an expired access token) instead of spending one of 3 OTP codes.
    if (fs.existsSync(file)) {
      const saved = await browser.newContext({ storageState: file });
      const me = await saved.request.get('/api/auth/me');
      if (me.ok() && (await me.json()).phone === DEALER[role]) {
        await saved.storageState({ path: file });
        await saved.close();
        continue;
      }
      await saved.close();
    }
    const context = await browser.newContext({ storageState: { cookies: [], origins: [] } });
    const page = await context.newPage();
    await authenticateAs(page, DEALER[role]);
    await context.storageState({ path: file });
    await context.close();
  }
});
