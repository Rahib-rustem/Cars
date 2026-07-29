import { test, expect } from '@playwright/test';

/**
 * Smoke test for the make/model filter cascade on /elanlar. Relies only on the vehicle
 * catalog (DB-or-JSON-fallback, always populated — see VehicleCatalogService) so it passes
 * against a completely fresh database with zero seeded listings.
 */
test.describe('cars search & filter', () => {
  test('picking a make from the suggest dropdown updates the field and the URL', async ({ page }) => {
    await page.goto('/elanlar');

    const makeInput = page.getByRole('combobox', { name: 'Marka' });
    await makeInput.click();

    const toyotaOption = page.getByRole('option', { name: 'Toyota', exact: true });
    await expect(toyotaOption).toBeVisible();
    await toyotaOption.click();

    await expect(makeInput).toHaveValue('Toyota');

    await page.getByRole('button', { name: 'Axtar' }).first().click();
    // A make-only filter resolves to the canonical SEO make-hub URL, not a ?make= query string.
    await expect(page).toHaveURL(/\/elanlar\/marka\/toyota/);
  });

  test('typing in the make field filters suggestions', async ({ page }) => {
    await page.goto('/elanlar');

    const makeInput = page.getByRole('combobox', { name: 'Marka' });
    await makeInput.click();
    await makeInput.fill('BMW');

    await expect(page.getByRole('option', { name: 'BMW', exact: true })).toBeVisible();
    await expect(page.getByRole('option', { name: 'Toyota', exact: true })).not.toBeVisible();
  });

  test('cars list page renders without a crash and shows the filter panel', async ({ page }) => {
    await page.goto('/elanlar');
    await expect(page.getByRole('combobox', { name: 'Marka' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Axtar' }).first()).toBeVisible();
  });
});
