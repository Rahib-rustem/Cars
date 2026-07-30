import { test, expect } from '@playwright/test';
import { createActiveListing } from './helpers/fixtures';

test('anonymous visitor can favorite a listing (stored locally, no login required)', async ({ page }) => {
  const listing = await createActiveListing(page);

  await page.goto(`/elanlar/${listing.slug}`);

  // The same car can render its own FavoriteButton twice on this page (main detail action +
  // a "similar listings" card showing this only-car-in-the-DB) — both reflect one shared
  // favorites state, so scoping to .first() is representative, not arbitrary.
  const favoriteButton = page.getByRole('button', { name: 'Sevimlilərə əlavə et' }).first();
  await expect(favoriteButton).toBeVisible();
  await favoriteButton.click();

  await expect(page.getByRole('button', { name: 'Sevimlilərdən sil' }).first()).toBeVisible();

  // Reload to confirm it actually persisted (localStorage), not just in-memory UI state.
  await page.reload();
  await expect(page.getByRole('button', { name: 'Sevimlilərdən sil' }).first()).toBeVisible();
});
