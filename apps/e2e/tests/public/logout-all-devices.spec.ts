import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { authenticateBuyer } from './helpers/auth';

/**
 * "Sign out of all devices" on the profile's Security section really ends every session:
 * another browser of the same account and the mobile app (Bearer) both lose access at once —
 * not after the 15-minute access-token lifetime — and no refresh token can start a new one.
 */

async function csrf(request: APIRequestContext): Promise<Record<string, string>> {
  const { headerName, token } = await (await request.get('/api/auth/csrf')).json();
  return { [headerName]: token };
}

/** Second web sign-in of the same phone, in its own browser context. */
async function signInWebAgain(page: Page, phone: string): Promise<void> {
  const send = await page.request.post('/api/auth/otp/send', { headers: await csrf(page.request), data: { phone } });
  expect(send.ok(), await send.text()).toBeTruthy();
  const { code } = await send.json();
  const verify = await page.request.post('/api/auth/otp/verify', {
    headers: await csrf(page.request),
    data: { phone, code },
  });
  expect(verify.ok(), await verify.text()).toBeTruthy();
}

/** The app's sign-in: Bearer tokens, no cookies. */
async function signInApp(request: APIRequestContext, phone: string): Promise<{ access: string; refresh: string }> {
  const send = await request.post('/api/mobile/v1/auth/otp/send', { data: { phone } });
  expect(send.ok(), await send.text()).toBeTruthy();
  const { code } = await send.json();
  const verify = await request.post('/api/mobile/v1/auth/otp/verify', {
    data: { phone, code, deviceId: 'e2e-phone', platform: 'IOS', appVersion: '1.0.0' },
  });
  expect(verify.ok(), await verify.text()).toBeTruthy();
  const body = await verify.json();
  return { access: body.accessToken, refresh: body.refreshToken };
}

test('sign out of all devices ends the other browser and the app at once', async ({ browser, page, playwright, baseURL }) => {
  const { phone } = await authenticateBuyer(page);

  const otherBrowser = await browser.newContext({ baseURL });
  const otherPage = await otherBrowser.newPage();
  await signInWebAgain(otherPage, phone);

  const app = await playwright.request.newContext({ baseURL });
  const appTokens = await signInApp(app, phone);
  const appAuth = { Authorization: `Bearer ${appTokens.access}` };

  // all three are signed in
  expect((await page.request.get('/api/auth/me')).status()).toBe(200);
  expect((await otherPage.request.get('/api/auth/me')).status()).toBe(200);
  expect((await app.get('/api/mobile/v1/auth/me', { headers: appAuth })).status()).toBe(200);

  // the user signs out of everything from the profile page
  await page.goto('/account/profile');
  await page.getByRole('heading', { name: 'Təhlükəsizlik' }).waitFor();
  await page.getByRole('button', { name: 'Bütün cihazlardan çıx' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByText('Bütün cihazlardan çıxılsın?')).toBeVisible();
  await dialog.getByRole('button', { name: 'Bütün cihazlardan çıx' }).click();
  await expect(page).toHaveURL(/\/login/);

  // this browser, the other browser and the app are all out — right away
  expect((await page.request.get('/api/auth/me')).status()).toBe(401);
  expect((await otherPage.request.get('/api/auth/me')).status()).toBe(401);
  expect((await app.get('/api/mobile/v1/auth/me', { headers: appAuth })).status()).toBe(401);

  // and nobody can renew: neither the other browser's refresh cookie nor the app's refresh token
  const webRefresh = await otherPage.request.post('/api/auth/refresh', { headers: await csrf(otherPage.request) });
  expect(webRefresh.status()).toBe(401);
  const appRefresh = await app.post('/api/mobile/v1/auth/refresh', { data: { refreshToken: appTokens.refresh } });
  expect(appRefresh.status()).toBe(401);

  // (signing in again right after is covered by SessionRevocationIntegrationTest — a 4th OTP to
  // the same phone here would hit the per-phone send limit, auth.otp_rate_limit, by design)

  await otherBrowser.close();
  await app.dispose();
});
