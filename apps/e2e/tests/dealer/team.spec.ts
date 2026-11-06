import { test, expect } from '@playwright/test';
import { authenticateAs, localTestPhone, toE164 } from '../public/helpers/realBusinessFlow';
import { NO_SESSION, open, sessionOf } from './session';

// DT-013 — docs/flows/dealer-team/CASES.md
test.use({ storageState: sessionOf('owner') });

test('owner invites a seller → the invitee accepts in their own session → a seller cannot bulk-delete', async ({ page, browser }) => {
  // The stand runs next dev: the first hit of a route compiles it (often 10–20 s).
  test.setTimeout(120_000);
  const local = localTestPhone();
  await open(page, '/dashboard/team');
  await page.getByLabel('Telefon nömrəsi').fill(local);
  await page.getByRole('radio', { name: /Satıcı/ }).check();
  await page.getByRole('button', { name: 'Dəvət göndər' }).click();
  await expect(page.getByText('Dəvət göndərildi').first()).toBeVisible();
  await expect(page.locator('[data-testid^="invitation-"]').filter({ hasText: toE164(local) })).toBeVisible();

  const invitee = await browser.newContext(NO_SESSION);
  const ip = await invitee.newPage();
  await authenticateAs(ip, toE164(local));
  await ip.goto('/devet');
  await ip.getByRole('button', { name: 'Qəbul et' }).click();
  // Accepting sends the new member to the salon's panel by itself (the "joined" note shows only
  // for that moment) — the redirect is the signal; the owner's list below proves the membership.
  await ip.waitForURL(/\/dashboard/, { timeout: 30_000 });
  await ip.goto('/dashboard/listings');
  await expect(ip.locator('[data-testid^="listing-row-"]').first()).toBeVisible();
  await expect(ip.getByLabel('Hamısını seç')).toHaveCount(0);
  await invitee.close();

  await page.reload();
  await expect(page.locator('[data-testid^="member-"]').filter({ hasText: toE164(local) })).toBeVisible();
  await expect(page.locator('[data-testid^="invitation-"]').filter({ hasText: toE164(local) })).toHaveCount(0);
  await expect(page.locator('[data-testid^="member-"]')).toHaveCount(4);
});
