import { expect, test } from '@playwright/test';
import { CAMRY, IONIQ, SPORTAGE } from '../../../fixtures/real-listings/listings';
import { authenticateAs } from '../../helpers/realBusinessFlow';
import { servedImageSize } from '../../../support/media';
import {
  fillContact,
  fillDescription,
  fillPriceMileageCity,
  fillVehicle,
  localPhone,
  myNewestListing,
  passPublishOtp,
  publishAndConfirm,
  uploadRealPhotos,
} from './realFlow';

/**
 * REAL-CRT-* — a person creates a listing in a real browser with a real car: catalog values picked by
 * name, the car's own photos, a real description (docs/flows/create-listing/CASES.md § REAL).
 */

test.describe.configure({ mode: 'serial' });
test.setTimeout(300_000);

test('REAL-CRT-001 — private seller, desktop: 2019 Toyota Camry from search to "Elan yaradıldı", every field reaches the server', async ({ page }) => {
  const phone = localPhone(101);
  await authenticateAs(page, `+994${phone.slice(1)}`);
  await page.goto('/elanlar/yarat');

  await fillVehicle(page, CAMRY);
  // the full-size originals: this case is the one that proves the 1024×768 standard on real photos
  const urls = await uploadRealPhotos(page, CAMRY.originals);

  // the seller makes the side view (2nd photo) the main one — the first tile is the main photo and
  // has no "Əsas şəkil et", so the first such button belongs to the 2nd photo
  const photos = page.locator('#listing-section-photos');
  await photos.getByRole('button', { name: 'Əsas şəkil et' }).first().click();
  const expectedOrder = [urls[1], urls[0], ...urls.slice(2)];

  await fillPriceMileageCity(page, CAMRY);
  await fillDescription(page, CAMRY.description);
  await fillContact(page, 'Rauf Məmmədov');

  // the review block repeats what was entered
  const review = page.getByRole('heading', { name: 'Yoxlama' }).locator('..');
  await expect(review).toBeVisible();
  for (const text of [/Toyota/, /Camry/, /2019/, /38\s?500/, /Bakı/]) {
    await expect(review).toContainText(text);
  }

  await publishAndConfirm(page);
  await expect(page).toHaveURL(/\/account/);

  const saved = await myNewestListing(page);
  expect(saved.status).toBe('PENDING_REVIEW');
  expect(saved).toMatchObject({
    make: 'Toyota', model: 'Camry', year: 2019, price: CAMRY.price, priceCurrency: 'AZN', mileage: CAMRY.mileage,
    fuelType: 'GASOLINE', transmission: 'AUTOMATIC', color: CAMRY.color, location: CAMRY.city,
    bodyType: CAMRY.body, drivetrain: CAMRY.drivetrain, contactName: 'Rauf Məmmədov',
  });
  expect(saved.generationId, 'generation id from the catalog').toBeTruthy();
  expect(saved.modificationId, 'modification id from the catalog').toBeTruthy();
  expect(saved.marketId, 'market "Rəsmi diler"').toBeTruthy();
  expect((saved.extraCodes as string[]).length, 'every equipment chip ticked').toBe(CAMRY.extras.length);
  expect(saved.description).toContain('Rəsmi dilerdən alınıb');

  const images = (saved.media as Array<{ url: string; mediaType: string }>).filter((m) => m.mediaType === 'IMAGE');
  expect(images.map((m) => m.url), 'photo order — the chosen main photo first').toEqual(expectedOrder);
  // every real 3264×2448 original is stored at the listing standard: 1024×768, aspect kept
  for (const img of images) {
    const { w, h } = await servedImageSize(page, img.url);
    expect([w, h], img.url).toEqual([1024, 768]);
  }
});

test('REAL-CRT-002 — guest, desktop: 2019 Kia Sportage — photos upload before sign-in, OTP at publish, the listing is the new account\'s', async ({ page }) => {
  const phone = localPhone(102);
  await page.goto('/elanlar/yarat');

  await fillVehicle(page, SPORTAGE);
  await expect(page.getByText('Elanı yayımlamaq üçün mobil nömrəniz və SMS kodu tələb olunacaq.')).toBeVisible();
  const urls = await uploadRealPhotos(page, SPORTAGE.photos);
  expect(urls.every((u) => u.includes('/draft-')), `guest photos go to a draft folder: ${urls.join(', ')}`).toBe(true);

  await fillPriceMileageCity(page, SPORTAGE);
  await fillDescription(page, SPORTAGE.description);
  await fillContact(page, 'Leyla Əliyeva', phone);

  await page.getByRole('button', { name: 'Elan yayımla', exact: true }).filter({ visible: true }).first().click();
  await passPublishOtp(page, phone);
  await expect(page.getByRole('heading', { name: 'Elan yaradıldı' })).toBeVisible({ timeout: 60_000 });
  await page.getByRole('button', { name: 'Anladım' }).click();

  const saved = await myNewestListing(page);
  expect(saved).toMatchObject({ make: 'Kia', model: 'Sportage', year: 2019, status: 'PENDING_REVIEW', contactName: 'Leyla Əliyeva' });
  expect(saved.contactPhone).toBe(`+994${phone.slice(1)}`);
  expect((saved.media as unknown[]).length).toBe(SPORTAGE.photos.length);
});

test.describe('phone 390 × 844', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test('REAL-CRT-003 — private seller on a phone: 2018 Hyundai IONIQ hybrid, published from the bottom bar, nothing scrolls sideways', async ({ page }) => {
    const phone = localPhone(103);
    await authenticateAs(page, `+994${phone.slice(1)}`);
    await page.goto('/elanlar/yarat');

    await fillVehicle(page, IONIQ);
    await uploadRealPhotos(page, IONIQ.photos);
    await fillPriceMileageCity(page, IONIQ);
    await fillDescription(page, IONIQ.description);
    await fillContact(page, 'Elvin Quliyev');

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, 'horizontal overflow in px').toBeLessThanOrEqual(0);

    const bar = page.locator('.fixed.inset-x-0.bottom-0');
    await expect(bar.getByRole('button', { name: 'Elan yayımla' })).toBeVisible();
    await bar.getByRole('button', { name: 'Elan yayımla' }).click();
    await expect(page.getByRole('heading', { name: 'Elan yaradıldı' })).toBeVisible({ timeout: 60_000 });
    await page.getByRole('button', { name: 'Anladım' }).click();

    const saved = await myNewestListing(page);
    expect(saved).toMatchObject({ make: 'Hyundai', model: 'IONIQ', fuelType: 'HYBRID', status: 'PENDING_REVIEW' });
  });
});
