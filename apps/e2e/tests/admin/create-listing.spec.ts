import { expect, test } from '@playwright/test';
import { signInAdmin } from '../support/admin';

/**
 * Admin panel "Yeni elan" — LISTING-ADM-001, docs/flows/create-listing/CASES.md.
 * Owner rule (2026-11-25): an admin creates a listing exactly as a user does — the same catalog
 * cascade, media upload and validators, not a second form. Today the panel opens its own
 * CarFormModal with free-text make/model, so this case is pinned as 🐞 until the flows are one.
 */
test('LISTING-ADM-001 — "Yeni elan" opens the same create flow a user gets (catalog make search, not free text)', async ({ page }) => {
  test.fail(true, 'GAP LISTING-ADM-001 (FLOW §3.7, §9 #14): the admin panel has its own free-text listing form');
  await signInAdmin(page);
  await page.goto('/cars');
  await page.getByRole('button', { name: 'Yeni elan' }).click();
  await expect(page.getByPlaceholder('Marka axtar...')).toBeVisible({ timeout: 10_000 });
});
