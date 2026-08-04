import path from 'node:path';
import { test, expect } from '@playwright/test';
import { authenticateBuyer } from './helpers/auth';
import { CREATE_LISTING_PHOTOS, fillVehicleDetailsUpToMedia } from './helpers/createListingFlow';

const FIXTURES = path.resolve(__dirname, '../fixtures');
const VIDEO_VALID = path.join(FIXTURES, 'car-test-video.mp4'); // 12s, real car photos slideshow
const VIDEO_TOO_SHORT = path.join(FIXTURES, 'car-test-video-tooshort.mp4'); // 3s (< 5s min)
const VIDEO_TOO_LONG = path.join(FIXTURES, 'car-test-video-toolong.mp4'); // 95s (> 90s max)

const photoInput = (page: import('@playwright/test').Page) =>
  page.locator('input[type="file"][accept="image/jpeg,image/png,image/webp"]');
const videoInput = (page: import('@playwright/test').Page) =>
  page.locator('input[type="file"][accept="video/mp4,video/quicktime"]');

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
  test('valid full flow: photos + real video publishes successfully', async ({ page }) => {
    await authenticateBuyer(page);
    await page.goto('/elanlar/yarat');

    await fillVehicleDetailsUpToMedia(page);
    await uploadPhotosAndWait(page, CREATE_LISTING_PHOTOS);

    await videoInput(page).setInputFiles(VIDEO_VALID);
    // VideoUploadSlot swaps its "add video" button for a <video src=…> preview once uploaded.
    await expect(page.locator('#listing-section-photos video')).toBeVisible({ timeout: 30000 });
    await expect(page.getByText('Yüklənir…')).toHaveCount(0, { timeout: 30000 });
    await expect(page.getByText('Yükləmə uğursuz oldu')).toHaveCount(0);

    await page.getByLabel('Adınız *').fill('Test Buyer Video');
    await page.getByLabel('Mobil nömrə *').fill('0501234568');

    await page.getByRole('button', { name: 'Elan yayımla' }).first().click();
    await expect(page.getByRole('heading', { name: 'Elan yaradıldı' })).toBeVisible({ timeout: 15000 });
    await page.getByRole('button', { name: 'Anladım' }).click();

    // Confirm the created listing actually persisted the video, not just the UI toast.
    // CarResponse exposes media as `media: MediaItem[]` (+ `primaryImageUrl`), not
    // `imageUrls`/`videoUrl` — those field names belong to CreateCarRequest, not the response.
    const res = await page.request.get('/api/account/listings?size=1&page=0&sort=createdAt,desc');
    expect(res.ok()).toBeTruthy();
    const body = await res.json();
    const listing = body.content[0];
    expect(listing.status).toBe('PENDING_REVIEW');
    const images = listing.media.filter((m: { mediaType: string }) => m.mediaType === 'IMAGE');
    const videos = listing.media.filter((m: { mediaType: string }) => m.mediaType === 'VIDEO');
    expect(images.length).toBeGreaterThanOrEqual(3);
    expect(videos.length).toBe(1);
    expect(listing.primaryImageUrl).toBeTruthy();
  });

  test('video shorter than 5s is rejected client-side, does not block publishing without it', async ({ page }) => {
    await authenticateBuyer(page);
    await page.goto('/elanlar/yarat');
    await fillVehicleDetailsUpToMedia(page);
    await uploadPhotosAndWait(page, CREATE_LISTING_PHOTOS);

    await videoInput(page).setInputFiles(VIDEO_TOO_SHORT);
    await expect(page.getByText('Video 5–90 saniyə arasında olmalıdır')).toBeVisible({ timeout: 15000 });
    await expect(page.locator('#listing-section-photos video')).toHaveCount(0);

    // Rejecting the video must not block publishing the rest of a valid listing.
    await page.getByLabel('Adınız *').fill('Test Buyer Short Video');
    await page.getByLabel('Mobil nömrə *').fill('0501234569');
    await page.getByRole('button', { name: 'Elan yayımla' }).first().click();
    await expect(page.getByRole('heading', { name: 'Elan yaradıldı' })).toBeVisible({ timeout: 15000 });
  });

  test('video longer than 90s is rejected client-side', async ({ page }) => {
    await authenticateBuyer(page);
    await page.goto('/elanlar/yarat');
    await fillVehicleDetailsUpToMedia(page);
    await uploadPhotosAndWait(page, CREATE_LISTING_PHOTOS);

    await videoInput(page).setInputFiles(VIDEO_TOO_LONG);
    await expect(page.getByText('Video 5–90 saniyə arasında olmalıdır')).toBeVisible({ timeout: 20000 });
    await expect(page.locator('#listing-section-photos video')).toHaveCount(0);
  });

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
