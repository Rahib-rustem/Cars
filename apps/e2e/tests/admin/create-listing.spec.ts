import { expect, test } from '@playwright/test';
import { signInAdmin } from '../support/admin';

/**
 * Admin panel "Yeni elan" — LISTING-ADM-001, docs/flows/create-listing/CASES.md.
 * Owner rule (2026-11-25): an admin creates a listing exactly as a user does — the same catalog
 * cascade, media upload and validators, not a second form. Since the shared @cars/listing-form
 * (2026-11-27) the panel's /cars/new is that form; the old free-text CarFormModal is gone.
 */
test('LISTING-ADM-001 — "Yeni elan" opens the same create flow a user gets (catalog make search, not free text)', async ({ page }) => {
  await signInAdmin(page);
  await page.goto('/cars');
  await page.getByRole('button', { name: 'Yeni elan' }).click();
  await expect(page.getByPlaceholder('Marka axtar...')).toBeVisible({ timeout: 10_000 });
});
