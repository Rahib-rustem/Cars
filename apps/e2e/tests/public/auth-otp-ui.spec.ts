import { expect, test, type Page } from '@playwright/test';
import { authenticateBuyer } from './helpers/auth';

/**
 * Auth in a real browser on the isolated stand (docs/flows/auth/CASES.md AUTH-E2E-*): the /login
 * OTP form end to end, its error states, the post-login redirect (and that it cannot leave the
 * site), the session gate on private pages, the silent refresh, logout, the profile's Security
 * section, and a session that ended elsewhere.
 *
 * Screenshots for the visual check go to E2E_SHOT_DIR (outside the repo) when it is set; every
 * auth screen is taken at 1280 and 390 width.
 *
 * Each scenario uses its own phone: one phone gets at most 3 OTP sends per 10 minutes.
 */

const SHOT_DIR = process.env.E2E_SHOT_DIR;

async function shoot(page: Page, name: string) {
  if (!SHOT_DIR) return;
  for (const [label, width] of [['1280', 1280], ['390', 390]] as const) {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
    await page.waitForTimeout(150);
    await page.screenshot({ path: `${SHOT_DIR}/${name}-${label}.png`, fullPage: true });
  }
  await page.setViewportSize({ width: 1280, height: 900 });
}

function newPhone(): string {
  return `50${Math.floor(1000000 + Math.random() * 8999999)}`; // 9 local digits, typed as a user would
}

async function csrf(page: Page): Promise<Record<string, string>> {
  const { headerName, token } = await (await page.request.get('/api/auth/csrf')).json();
  return { [headerName]: token };
}

const PHONE_LABEL = 'Mobil nömrə';

test.describe('login page — OTP', () => {
  test('phone → code (dev code pre-filled) → signed in and sent to ?redirect=', async ({ page, context }) => {
    await page.goto('/login?redirect=%2Faccount%2Fprofile');
    await expect(page.getByRole('heading', { name: 'Hesabınıza daxil olun' })).toBeVisible();
    await shoot(page, 'login-phone-step');

    const local = newPhone();
    await page.getByLabel(PHONE_LABEL).fill(local);
    await expect(page.getByLabel(PHONE_LABEL)).toHaveValue(`0${local.slice(0, 2)} ${local.slice(2, 5)} ${local.slice(5, 7)} ${local.slice(7)}`);
    await page.getByRole('button', { name: 'Kod al' }).click();

    await expect(page.getByText('nömrəsinə kod göndərildi')).toBeVisible();
    await expect(page.getByText(/Yerli rejim: kod — \d{6}/)).toBeVisible();
    await expect(page.getByText(/Kodu \d+ saniyə sonra yenidən göndərə bilərsiniz/)).toBeVisible();
    await shoot(page, 'login-code-step');

    await page.getByRole('button', { name: 'Təsdiq et' }).click();
    await expect(page).toHaveURL(/\/account\/profile$/);

    const cookies = await context.cookies();
    const access = cookies.find((c) => c.name === 'ACCESS_TOKEN');
    const refresh = cookies.find((c) => c.name === 'REFRESH_TOKEN');
    expect(access?.httpOnly).toBe(true);
    expect(refresh?.httpOnly).toBe(true);
    expect(refresh?.path).toBe('/api/auth');
    expect(cookies.find((c) => c.name === 'cars_auth')?.value).toBe('1');
    expect(await page.evaluate(() => document.cookie)).not.toContain('ACCESS_TOKEN'); // not readable by JS
  });

  test('a wrong code shows the real reason and empties the boxes', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel(PHONE_LABEL).fill(newPhone());
    await page.getByRole('button', { name: 'Kod al' }).click();
    await expect(page.getByText(/Yerli rejim: kod — (\d{6})/)).toBeVisible();
    const devCode = ((await page.getByText(/Yerli rejim: kod — \d{6}/).textContent()) ?? '').match(/\d{6}/)?.[0] ?? '';
    const wrong = devCode === '000000' ? '111111' : '000000';

    const boxes = page.locator('input[inputmode="numeric"]');
    await boxes.first().focus();
    for (let i = 0; i < 6; i++) await page.keyboard.press('Backspace');
    await boxes.first().fill('');
    for (let i = 0; i < 6; i++) await boxes.nth(i).fill(wrong[i]);
    await page.getByRole('button', { name: 'Təsdiq et' }).click();

    await expect(page.getByText('Kod yanlışdır. Yenidən cəhd edin.')).toBeVisible();
    for (let i = 0; i < 6; i++) await expect(boxes.nth(i)).toHaveValue('');
    await shoot(page, 'login-code-error');
  });

  test('an incomplete number is rejected on the page, nothing is sent', async ({ page }) => {
    await page.goto('/login');
    let sent = false;
    page.on('request', (r) => { if (r.url().includes('/api/auth/otp/send')) sent = true; });
    await page.getByLabel(PHONE_LABEL).fill('50123');
    await page.getByRole('button', { name: 'Kod al' }).click();
    await expect(page.getByText('Düzgün nömrə daxil edin')).toBeVisible();
    expect(sent).toBe(false);
    await shoot(page, 'login-phone-error');
  });

  test('the 4th code for one phone within 10 minutes: "too often" message', async ({ page }) => {
    const local = newPhone();
    for (let i = 0; i < 3; i++) {
      const r = await page.request.post('/api/auth/otp/send', { headers: await csrf(page), data: { phone: `+994${local}` } });
      expect(r.ok()).toBeTruthy();
    }
    await page.goto('/login');
    await page.getByLabel(PHONE_LABEL).fill(local);
    await page.getByRole('button', { name: 'Kod al' }).click();
    await expect(page.getByText('Çox tez-tez kod tələb etdiniz. Bir az gözləyin.')).toBeVisible();
    await shoot(page, 'login-rate-limit');
  });

  test('?redirect= to another site is ignored — after sign-in the user stays on Avtoline', async ({ page, baseURL }) => {
    await page.goto('/login?redirect=https%3A%2F%2Fevil.example%2Fsteal');
    await page.getByLabel(PHONE_LABEL).fill(newPhone());
    await page.getByRole('button', { name: 'Kod al' }).click();
    await page.getByRole('button', { name: 'Təsdiq et' }).click();
    await page.waitForURL((url) => url.pathname === '/');
    expect(new URL(page.url()).origin).toBe(new URL(baseURL!).origin);
  });

  test('en / ru: the login page follows the locale cookie', async ({ page, context, baseURL }) => {
    const domain = new URL(baseURL!).hostname;
    for (const [locale, title, button] of [
      ['en', 'Sign in to your account', 'Get code'],
      ['ru', 'Войдите в свой аккаунт', 'Получить код'],
    ] as const) {
      await context.addCookies([{ name: 'locale', value: locale, domain, path: '/' }]);
      await page.goto('/login');
      await expect(page.getByRole('heading', { name: title })).toBeVisible();
      await expect(page.getByRole('button', { name: button })).toBeVisible();
    }
  });
});

test.describe('session', () => {
  test('a private page without any session cookie goes to /login with the way back', async ({ page }) => {
    await page.goto('/account/profile');
    await expect(page).toHaveURL(/\/login\?redirect=%2Faccount%2Fprofile$/);
  });

  test('expired access cookie, live refresh cookie: the page silently refreshes and loads', async ({ page, context }) => {
    await authenticateBuyer(page);
    const before = (await context.cookies()).find((c) => c.name === 'ACCESS_TOKEN')?.value;
    await context.clearCookies({ name: 'ACCESS_TOKEN' });
    // the middleware gate passes on the hint cookie, the client refreshes on the first 401
    await context.addCookies([{ name: 'cars_auth', value: '1', url: page.url() === 'about:blank' ? 'http://localhost:13000' : page.url() }]);

    const refreshed = page.waitForResponse((r) => r.url().endsWith('/api/auth/refresh') && r.status() === 200);
    await page.goto('/account/profile');
    await refreshed;
    await expect(page.getByRole('heading', { name: 'Təhlükəsizlik' })).toBeVisible();
    const after = (await context.cookies()).find((c) => c.name === 'ACCESS_TOKEN')?.value;
    expect(after).toBeTruthy();
    expect(after).not.toBe(before);
  });

  test('logout from the user menu ends the session on the server', async ({ page }) => {
    await authenticateBuyer(page);
    await page.goto('/account/profile');
    await page.getByRole('button', { name: 'Hesab menyusu' }).first().click();
    await page.getByRole('menuitem', { name: 'Çıxış' }).click();
    await expect.poll(async () => (await page.request.get('/api/auth/me')).status()).toBe(401);
    await expect.poll(async () => page.evaluate(() => localStorage.getItem('auth_user'))).toBeNull();
  });

  /** 🐞 AUTH-WEB-061: the user signed out of all devices from the app; this browser still has its
   * cached user and its (now dead) cookies. Opening a PUBLIC page throws the visitor to /login:
   * bootstrap GET /auth/me 401 → silent refresh 401 → onUnauthorized → /login.
   * Expected: the visitor stays on the page as a guest. */
  test('a session that ended elsewhere does not throw the visitor off a public page (🐞 AUTH-WEB-061)', async ({ page, playwright, baseURL }) => {
    test.fail(true, '🐞 AUTH-WEB-061 — bootstrap /auth/me 401 → failed refresh → onUnauthorized → /login');
    const { phone } = await authenticateBuyer(page);
    await page.goto('/elanlar');
    await page.waitForLoadState('networkidle');

    const app = await playwright.request.newContext({ baseURL });
    const { code } = await (await app.post('/api/mobile/v1/auth/otp/send', { data: { phone } })).json();
    const tokens = await (await app.post('/api/mobile/v1/auth/otp/verify', {
      data: { phone, code, deviceId: 'e2e-061', platform: 'IOS', appVersion: '1.0.0' },
    })).json();
    expect((await app.post('/api/mobile/v1/auth/logout-all', {
      headers: { Authorization: `Bearer ${tokens.accessToken}` },
    })).status()).toBe(200);
    await app.dispose();

    const calls: string[] = [];
    page.on('response', (r) => { if (r.url().includes('/api/auth/')) calls.push(`${new URL(r.url()).pathname} ${r.status()}`); });
    await page.goto('/elanlar');
    await page.waitForTimeout(3000);
    test.info().annotations.push({ type: 'observed', description: `${page.url()} ${calls.join(', ')}` });
    expect(new URL(page.url()).pathname).toBe('/elanlar');
  });
});

test.describe('profile → Təhlükəsizlik (sign out of all devices)', () => {
  test('section, confirm dialog and a server failure — visible reason, still signed in', async ({ page }) => {
    await authenticateBuyer(page);
    await page.goto('/account/profile');
    const heading = page.getByRole('heading', { name: 'Təhlükəsizlik' });
    await heading.scrollIntoViewIfNeeded();
    await expect(page.getByText('Hesabınıza daxil olunmuş bütün cihazlardan')).toBeVisible();
    await shoot(page, 'profile-security');

    await page.getByRole('button', { name: 'Bütün cihazlardan çıx' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByText('Bütün cihazlardan çıxılsın?')).toBeVisible();
    await shoot(page, 'profile-security-dialog');

    // cancel: nothing happens
    await dialog.getByRole('button', { name: 'İmtina' }).click();
    await expect(dialog).toBeHidden();
    expect((await page.request.get('/api/auth/me')).status()).toBe(200);

    // the server fails: the reason is shown and the user stays signed in
    await page.route('**/api/auth/logout-all', (route) => route.fulfill({
      status: 503, contentType: 'application/json', body: JSON.stringify({ status: 503, code: 'service.sms_unavailable' }),
    }));
    await page.getByRole('button', { name: 'Bütün cihazlardan çıx' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Bütün cihazlardan çıx' }).click();
    await expect(page.getByText('SMS göndərilmədi. Bir az sonra cəhd edin.')).toBeVisible();
    await expect(page).toHaveURL(/\/account\/profile$/);
    expect((await page.request.get('/api/auth/me')).status()).toBe(200);
    await shoot(page, 'profile-security-error');
  });
});
