import { test, expect } from '@playwright/test';
import { authenticateBuyer } from './helpers/auth';
import { CREATE_LISTING_PHOTOS, fillVehicleDetailsUpToMedia } from './helpers/createListingFlow';

// Video upload (trim modal, 5 s minimum, 90 s trim, server-side limits) lives in
// tests/public/media/ — it replaced the video cases here, which predated the trim modal.

const photoInput = (page: import('@playwright/test').Page) =>
  page.locator('input[type="file"][accept="image/jpeg,image/png,image/webp"]');

/** Waits for the 3 photos to be selected AND fully uploaded/confirmed (not just previewed
 * locally) — VideoUploadSlot/photo grid render local blob previews immediately on selection,
 * before the presign→PUT→confirm round trip resolves, so publish must wait for the spinner
 * to clear or it can race a still-in-flight confirm call. */
async function uploadPhotosAndWait(page: import('@playwright/test').Page, files: string[]) {
  await photoInput(page).setInputFiles(files);
  await expect(page.locator('#listing-section-photos img')).toHaveCount(files.length, { timeout: 30000 });
  await expect(page.getByText('Yüklənir…')).toHaveCount(0, { timeout: 30000 });
}

test.describe('create-listing — media + validation, professional pass', () => {
  test('fewer than 3 photos blocks publish with a minimum-photos error', async ({ page }) => {
    await authenticateBuyer(page);
    await page.goto('/elanlar/yarat');
    await fillVehicleDetailsUpToMedia(page);
    await uploadPhotosAndWait(page, CREATE_LISTING_PHOTOS.slice(0, 2));

    await page.getByLabel('Adınız *').fill('Test Buyer Few Photos');
    await page.getByLabel('Mobil nömrə *').fill('0501234570');
    await page.getByRole('button', { name: 'Elan yayımla' }).first().click();

    await expect(page.getByRole('heading', { name: 'Elan yaradıldı' })).not.toBeVisible({ timeout: 3000 });
    await expect(page.getByText('Minimum 3, maksimum 25 şəkil əlavə edin.').first()).toBeVisible();
  });

  test('invalid VIN blocks publish', async ({ page }) => {
    await authenticateBuyer(page);
    await page.goto('/elanlar/yarat');
    await fillVehicleDetailsUpToMedia(page);

    await page.getByLabel('VIN-kod (İstəyə bağlı)').fill('NOT-A-VALID-VIN');

    await uploadPhotosAndWait(page, CREATE_LISTING_PHOTOS);

    await page.getByLabel('Adınız *').fill('Test Buyer Bad Vin');
    await page.getByLabel('Mobil nömrə *').fill('0501234571');
    await page.getByRole('button', { name: 'Elan yayımla' }).first().click();

    await expect(page.getByRole('heading', { name: 'Elan yaradıldı' })).not.toBeVisible({ timeout: 3000 });
  });

  test('invalid phone number blocks publish', async ({ page }) => {
    await authenticateBuyer(page);
    await page.goto('/elanlar/yarat');
    await fillVehicleDetailsUpToMedia(page);
    await uploadPhotosAndWait(page, CREATE_LISTING_PHOTOS);

    await page.getByLabel('Adınız *').fill('Test Buyer Bad Phone');
    await page.getByLabel('Mobil nömrə *').fill('123');
    await page.getByRole('button', { name: 'Elan yayımla' }).first().click();

    await expect(page.getByRole('heading', { name: 'Elan yaradıldı' })).not.toBeVisible({ timeout: 3000 });
  });

  test('negative price blocks publish', async ({ page }) => {
    await authenticateBuyer(page);
    await page.goto('/elanlar/yarat');
    await fillVehicleDetailsUpToMedia(page, { price: '-500' });
    await uploadPhotosAndWait(page, CREATE_LISTING_PHOTOS);

    await page.getByLabel('Adınız *').fill('Test Buyer Bad Price');
    await page.getByLabel('Mobil nömrə *').fill('0501234572');
    await page.getByRole('button', { name: 'Elan yayımla' }).first().click();

    await expect(page.getByRole('heading', { name: 'Elan yaradıldı' })).not.toBeVisible({ timeout: 3000 });
  });

  test('a name that reads as an insult is rejected as contact name', async ({ page }) => {
    await authenticateBuyer(page);
    await page.goto('/elanlar/yarat');
    await fillVehicleDetailsUpToMedia(page);
    await uploadPhotosAndWait(page, CREATE_LISTING_PHOTOS);

    await page.getByLabel('Adınız *').fill('Axmaq Insan');
    await page.getByLabel('Mobil nömrə *').fill('0501234573');
    await page.getByRole('button', { name: 'Elan yayımla' }).first().click();

    await expect(page.getByRole('heading', { name: 'Elan yaradıldı' })).not.toBeVisible({ timeout: 3000 });
  });

  test('NEW condition (0 mileage) with a damage flag checked blocks publish', async ({ page }) => {
    await authenticateBuyer(page);
    await page.goto('/elanlar/yarat');
    await fillVehicleDetailsUpToMedia(page, { mileage: '0' });

    await page.getByRole('button', { name: /^Vuruğu var/ }).click();

    await uploadPhotosAndWait(page, CREATE_LISTING_PHOTOS);

    await page.getByLabel('Adınız *').fill('Test Buyer New Damaged');
    await page.getByLabel('Mobil nömrə *').fill('0501234574');
    await page.getByRole('button', { name: 'Elan yayımla' }).first().click();

    await expect(page.getByRole('heading', { name: 'Elan yaradıldı' })).not.toBeVisible({ timeout: 3000 });
  });
});
