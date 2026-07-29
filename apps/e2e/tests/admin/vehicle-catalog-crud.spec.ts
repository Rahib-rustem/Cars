import { test, expect } from '@playwright/test';

const ADMIN_EMAIL = 'e2e-admin@example.com';
const ADMIN_PASSWORD = 'E2eTestPassword123!';

/**
 * Gets an authenticated admin session purely via API. On a fresh database (CI, throwaway
 * local) it bootstraps the first superadmin (open only while no admin exists — see
 * AuthService.isBootstrapRegistrationOpen()); on re-runs against the same database it logs in
 * with the same fixed credentials instead. Both endpoints set the same session cookies a UI
 * login would (writeSessionCookies), and the admin SPA hydrates its auth state purely from
 * those cookies on boot (unlike the public app, no localStorage hint is needed) — so no UI
 * login step is required afterward.
 */
async function loginAsAdmin(page: import('@playwright/test').Page) {
  const csrfRes = await page.request.get('/api/auth/csrf');
  const { headerName, token } = await csrfRes.json();
  const csrfHeaders = { [headerName]: token };

  const status = await page.request.get('/api/auth/admin/setup-status');
  const { registrationAllowed } = await status.json();

  if (registrationAllowed) {
    const res = await page.request.post('/api/auth/admin/register', {
      headers: csrfHeaders,
      data: {
        firstName: 'E2E',
        lastName: 'Admin',
        email: ADMIN_EMAIL,
        password: ADMIN_PASSWORD,
        phone: `+99450${Math.floor(1000000 + Math.random() * 8999999)}`,
      },
    });
    if (!res.ok()) {
      throw new Error(`Admin bootstrap failed (${res.status()}): ${await res.text()}`);
    }
    return;
  }

  const res = await page.request.post('/api/auth/login', {
    headers: csrfHeaders,
    data: { email: ADMIN_EMAIL, password: ADMIN_PASSWORD },
  });
  if (!res.ok()) {
    throw new Error(
      `Admin login failed (${res.status()}) — an admin exists on this database but is not the ` +
        `e2e-suite admin (${ADMIN_EMAIL}). Run against a fresh database. ${await res.text()}`,
    );
  }
}

test.describe('admin vehicle catalog — makes CRUD', () => {
  test('create, edit, and delete a make', async ({ page }) => {
    await loginAsAdmin(page);

    await page.goto('/vehicle-catalog');

    const makeName = `E2E Make ${Date.now()}`;
    const updatedName = `${makeName} (updated)`;

    await page.getByRole('button', { name: 'Yeni əlavə et' }).click();
    await page.getByLabel('Ad').fill(makeName);
    await page.getByRole('button', { name: 'Saxla' }).click();

    const row = page.getByRole('row', { name: makeName });
    await expect(row).toBeVisible();

    await row.getByRole('button', { name: 'Düzəlt' }).click();
    const nameField = page.getByLabel('Ad');
    await nameField.fill(updatedName);
    await page.getByRole('button', { name: 'Saxla' }).click();

    const updatedRow = page.getByRole('row', { name: updatedName });
    await expect(updatedRow).toBeVisible();

    await updatedRow.getByRole('button', { name: 'Sil' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Sil' }).click();

    await expect(page.getByRole('row', { name: updatedName })).not.toBeVisible();
  });
});
