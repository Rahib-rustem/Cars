import { test, expect } from '@playwright/test';
import { authenticateBuyer } from './helpers/auth';
import { fillAndPublishListing, getMyLatestListingId } from './helpers/createListingFlow';

test('owner can delete their own listing from /account', async ({ page }) => {
  await authenticateBuyer(page);

  await page.goto('/elanlar/yarat');
  await fillAndPublishListing(page);
  const listingId = await getMyLatestListingId(page);

  await page.goto('/account');

  // Scope to the row for the exact listing just created (by id, via its href) — a loose
  // text filter is ambiguous once more than one listing exists for this account.
  const row = page.getByRole('listitem').filter({ has: page.locator(`a[href^="/elanlar/${listingId}-"]`) });
  await expect(row).toBeVisible();

  await row.getByRole('button', { name: 'Əməliyyatlar' }).click();
  await page.getByRole('menuitem', { name: 'Sil' }).click();
  await page.getByRole('button', { name: 'Sil' }).last().click();

  await expect(page.getByText('Elan silindi')).toBeVisible();
  // Traced network-level: the reload fires and resolves correctly within ~50ms in isolation.
  // The extra margin here is for next dev cold-compiling /account on its first visit when this
  // spec runs late in a full-suite run, not a race in the reload logic itself.
  await expect(row).not.toBeVisible({ timeout: 15_000 });

  const check = await page.request.get(`/api/cars/${listingId}`);
  expect(check.status()).toBe(404);
});
