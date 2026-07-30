import { test, expect } from '@playwright/test';
import { authenticateBuyer } from './helpers/auth';
import { fillAndPublishListing, getMyLatestListingId } from './helpers/createListingFlow';

test('owner can edit their own listing — price change resets it to pending review', async ({ page }) => {
  await authenticateBuyer(page);

  // Create through the real form (not a minimal API fixture) so every catalog id the edit
  // form expects (generation/fuelType/drivetrain/transmission/modification) is genuinely set —
  // an admin-API-seeded car with only scalar fields fails the edit page's own validation.
  await page.goto('/elanlar/yarat');
  await fillAndPublishListing(page);
  const listingId = await getMyLatestListingId(page);

  await page.goto(`/account/listings/${listingId}/edit`);

  const priceInput = page.locator('input[inputmode="numeric"]').first();
  await expect(priceInput).toBeVisible();
  await priceInput.fill('30000');

  await page.getByRole('button', { name: 'Yadda saxla' }).click();

  await expect(page.getByRole('heading', { name: 'Elan yeniləndi' })).toBeVisible({ timeout: 15000 });
  await page.getByRole('button', { name: 'Anladım' }).click();

  // Edits always go back through moderation — the owner sees it as pending, not silently live.
  await expect(page).toHaveURL(/\/account/);

  const check = await page.request.get(`/api/cars/${listingId}`);
  const updated = await check.json();
  expect(updated.status).toBe('PENDING_REVIEW');
  expect(Number(updated.price)).toBe(30000);
});
