import path from 'node:path';

/** Saved sessions from dealer.setup.ts. */
export const sessionOf = (role: 'owner' | 'manager' | 'staff') => path.resolve(__dirname, '../../.auth', `${role}.json`);
/** A browser context with NO session — browser.newContext() would inherit the spec's storageState. */
export const NO_SESSION = { storageState: { cookies: [], origins: [] } };
/** page.goto that tolerates one net::ERR_ABORTED — next dev's first compile of a route sometimes
 * redirects/reloads the frame mid-navigation. */
export async function open(page: import('@playwright/test').Page, url: string): Promise<void> {
  try {
    await page.goto(url);
  } catch (e) {
    if (!String(e).includes('ERR_ABORTED')) throw e;
    await page.goto(url);
  }
}
export const SALON_SLUG = 'avtoline-test-motors';
