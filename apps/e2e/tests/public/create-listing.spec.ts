import path from 'node:path';
import { test, expect, type Page } from '@playwright/test';
import { authenticateBuyer } from './helpers/auth';

const FIXTURES = path.resolve(__dirname, '../fixtures');
// 960x720 (min edge must be ≥640 — packages/shared/src/media/constants.ts) with a
// high-frequency block-noise pattern so the blur/sharpness probe accepts them too.
const PHOTOS = [1, 2, 3].map((i) => path.join(FIXTURES, `car-${i}-hires.jpg`));

/** Accessible name of a SelectedChip's clear button — see ListingDetailsForm.tsx SelectedChip. */
const CLEAR_SELECTION_LABEL = 'Seçimi ləğv et';

/**
 * Cascading vehicle fields (year/body/generation/fuelType/…) sometimes auto-select
 * themselves after a short delay when there's exactly one option (see
 * useAutoSelectSingleOption.ts). So for each step we first wait for *either* the
 * picker or the resulting "selected chip" to show up, and only click a picker option
 * if the field isn't already filled.
 */
async function pickFirstOption(page: Page, sectionId: string) {
  const section = page.locator(`#listing-section-${sectionId}`);
  await section.first().waitFor({ state: 'visible', timeout: 15000 });

  const alreadySelected = section.getByRole('button', { name: CLEAR_SELECTION_LABEL });
  if (await alreadySelected.count()) return;

  const option = section.locator('button').first();
  await option.waitFor({ state: 'visible' });
  await option.click();
}

/** Modification step only renders when the chosen generation has modification-level data. */
async function maybePickModification(page: Page) {
  const section = page.locator('#listing-section-modification');
  try {
    await section.first().waitFor({ state: 'attached', timeout: 5000 });
  } catch {
    return;
  }
  await pickFirstOption(page, 'modification');
}

test('buyer can create a listing through the full picker flow', async ({ page }) => {
  await authenticateBuyer(page);
  await page.goto('/elanlar/yarat');

  // --- Vehicle identity cascade ---
  await page.getByPlaceholder('Marka axtar...').fill('Toyota');
  await page.getByRole('button', { name: 'Toyota', exact: true }).click();

  await pickFirstOption(page, 'model');
  await pickFirstOption(page, 'year');
  await pickFirstOption(page, 'body');
  await pickFirstOption(page, 'generation');
  await pickFirstOption(page, 'fuelType');
  await pickFirstOption(page, 'drivetrain');
  await pickFirstOption(page, 'transmission');
  await maybePickModification(page);

  // --- Appearance / market ---
  await pickFirstOption(page, 'color');
  await pickFirstOption(page, 'market');

  // --- Price + mileage — the only two inputMode="numeric" inputs on the page ---
  const numericInputs = page.locator('input[inputmode="numeric"]');
  await numericInputs.nth(0).fill('25000'); // price
  await numericInputs.nth(1).fill('50000'); // mileage (km) — keeps condition = USED

  // --- Location ---
  await page
    .locator('#listing-section-location')
    .getByRole('button', { name: 'Şəhər seçin' })
    .click();
  await page.getByRole('button', { name: 'Bakı', exact: true }).first().click();

  // --- Photos: real hidden file input, no visible "add" click required ---
  const fileInput = page.locator('input[type="file"][accept="image/jpeg,image/png,image/webp"]');
  await fileInput.setInputFiles(PHOTOS);
  // All 3 upload tiles appear, then every per-tile spinner ("Yüklənir…") clears —
  // confirms the presign → PUT → confirm round trip finished for all photos.
  await expect(page.locator('#listing-section-photos img')).toHaveCount(3, { timeout: 30000 });
  await expect(page.getByText('Yüklənir…')).toHaveCount(0, { timeout: 30000 });

  // --- Contact ---
  await page.getByLabel('Adınız *').fill('Test Buyer');
  await page.getByLabel('Mobil nömrə *').fill('0501234567');

  // --- Publish ---
  await page.getByRole('button', { name: 'Elan yayımla' }).first().click();

  // --- Success: ListingResultModal (listing created as pending review) ---
  await expect(page.getByRole('heading', { name: 'Elan yaradıldı' })).toBeVisible({
    timeout: 15000,
  });
  await page.getByRole('button', { name: 'Anladım' }).click();
});
