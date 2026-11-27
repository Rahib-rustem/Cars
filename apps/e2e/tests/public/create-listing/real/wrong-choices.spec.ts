import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { CAMRY, SPORTAGE } from '../../../fixtures/real-listings/listings';
import { authenticateAs } from '../../helpers/realBusinessFlow';
import { publishButton, watchCreateCalls, getMyLatestListing } from '../../helpers/createListingFlow';
import { MEDIA_ERROR_TEXT, photoInput } from '../../../support/media';
import {
  fillContact,
  fillDescription,
  fillPriceMileageCity,
  fillVehicle,
  localPhone,
  myNewestListing,
  passPublishOtp,
  pickMakeAndModel,
  pickOption,
  publishAndConfirm,
  uploadRealPhotos,
} from './realFlow';

/**
 * REAL-WRG-* — the person makes wrong choices on the way (docs/flows/create-listing/CASES.md § REAL):
 * changes the make mid-way, clears a step, adds the same photo twice, removes one, a non-image
 * file, empty/invalid fields, closes the sign-in dialog, double-clicks publish.
 */

test.describe.configure({ mode: 'serial' });
test.setTimeout(300_000);

const CLEAR = 'Seçimi ləğv et';

async function signIn(page: Page, n: number) {
  await authenticateAs(page, `+994${localPhone(n).slice(1)}`);
  await page.goto('/elanlar/yarat');
}

/** Number of the person's own listings (account view). */
async function myListingTotal(page: Page): Promise<number> {
  const res = await page.request.get('/api/account/listings?size=1&page=0');
  return (await res.json()).totalElements ?? 0;
}

test('REAL-WRG-001 — Camry picked, then the make changed to Kia: everything after it resets, the listing is a Sportage', async ({ page }) => {
  await signIn(page, 201);
  await pickMakeAndModel(page, CAMRY);
  await pickOption(page, 'year', String(CAMRY.year));
  await pickOption(page, 'body', CAMRY.body, { exact: false });

  // change of mind: clear the make
  await page.getByRole('button', { name: CLEAR }).filter({ hasText: 'Toyota' }).click();
  await expect(page.getByRole('button', { name: CLEAR }).filter({ hasText: 'Camry' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: CLEAR }).filter({ hasText: 'Sedan' })).toHaveCount(0);

  await fillVehicle(page, SPORTAGE);
  await uploadRealPhotos(page, SPORTAGE.photos.slice(0, 3));
  await fillPriceMileageCity(page, SPORTAGE);
  await fillDescription(page, SPORTAGE.description);
  await fillContact(page, 'Nigar Hüseynova');
  await publishAndConfirm(page);

  const saved = await myNewestListing(page);
  expect(saved).toMatchObject({ make: 'Kia', model: 'Sportage', year: 2019, bodyType: SPORTAGE.body, status: 'PENDING_REVIEW' });
});

test('REAL-WRG-002 — an answered fuel type is cleared: the steps after it empty and stay empty until fuel is chosen again', async ({ page }) => {
  await signIn(page, 202);
  await pickMakeAndModel(page, CAMRY);
  await pickOption(page, 'year', String(CAMRY.year));
  await pickOption(page, 'body', CAMRY.body, { exact: false });
  await pickOption(page, 'generation', CAMRY.generation, { exact: false });
  await pickOption(page, 'fuelType', CAMRY.fuel);
  await pickOption(page, 'drivetrain', CAMRY.drivetrain);

  await page.getByRole('button', { name: CLEAR }).filter({ hasText: 'Yanacaq növü' }).click();
  await expect(page.getByRole('button', { name: CLEAR }).filter({ hasText: 'Ötürücü' })).toHaveCount(0);
  // the single-option steps after it must not refill themselves behind the user's back
  await page.waitForTimeout(1_500);
  await expect(page.getByRole('button', { name: CLEAR }).filter({ hasText: 'Ötürücü' })).toHaveCount(0);

  await pickOption(page, 'fuelType', CAMRY.fuel);
  await pickOption(page, 'drivetrain', CAMRY.drivetrain);
  await pickOption(page, 'transmission', CAMRY.transmission);
  await expect(page.getByRole('button', { name: CLEAR }).filter({ hasText: 'Sürətlər qutusu' })).toContainText(CAMRY.transmission);
});

test('REAL-WRG-003 — the same photo twice is refused; a removed photo leaves 2 and publish is blocked with the photo message', async ({ page }) => {
  await signIn(page, 203);
  await fillVehicle(page, CAMRY);
  await uploadRealPhotos(page, CAMRY.photos.slice(0, 3));

  await photoInput(page).setInputFiles([CAMRY.photos[0]]);
  await expect(page.getByText(MEDIA_ERROR_TEXT.imageDuplicate)).toBeVisible({ timeout: 30_000 });
  await expect(page.locator('#listing-section-photos img[src^="http"]')).toHaveCount(3);

  await page.locator('#listing-section-photos').getByRole('button', { name: 'Sil' }).last().click();
  await expect(page.locator('#listing-section-photos img[src^="http"]')).toHaveCount(2);

  await fillPriceMileageCity(page, CAMRY);
  await fillContact(page, 'Rauf Məmmədov');
  const calls = watchCreateCalls(page);
  await publishButton(page).click();
  await expect(page.getByText('Minimum 3, maksimum 25 şəkil əlavə edin.').first()).toBeVisible();
  expect(calls.count(), 'nothing sent').toBe(0);

  // one more real photo → publish goes through
  await uploadRealPhotos(page, [CAMRY.photos[4]]);
  await publishAndConfirm(page);
  expect(((await myNewestListing(page)).media as unknown[]).length).toBe(3);
});

test('REAL-WRG-004 — a file named .jpg that is not an image is refused with its reason, nothing uploads', async ({ page }) => {
  await signIn(page, 204);
  await fillVehicle(page, CAMRY);
  const fake = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'real-wrg-')), 'camry-front.jpg');
  fs.writeFileSync(fake, 'This is a text file pretending to be a photo of a Toyota Camry.\n'.repeat(200));
  let uploads = 0;
  page.on('request', (r) => { if (r.method() === 'POST' && new URL(r.url()).pathname === '/api/media/photos') uploads += 1; });

  await photoInput(page).setInputFiles([fake]);
  await expect(page.getByText(MEDIA_ERROR_TEXT.imageType).or(page.getByText(MEDIA_ERROR_TEXT.imageEmpty)).first()).toBeVisible({ timeout: 30_000 });
  await expect(page.locator('#listing-section-photos img[src^="http"]')).toHaveCount(0);
  expect(uploads).toBe(0);
});

test('REAL-WRG-005 — empty price, mileage and city, a half phone number and an insulting name each say what is wrong; fixed, it publishes', async ({ page }) => {
  await signIn(page, 205);
  await fillVehicle(page, CAMRY);
  await uploadRealPhotos(page, CAMRY.photos.slice(0, 3));
  await fillContact(page, 'Axmaq Insan', '050 123');
  const calls = watchCreateCalls(page);

  await publishButton(page).click();
  for (const message of [
    'Düzgün qiymət daxil edin.',
    'Yürüşü daxil edin.',
    'Şəhəri seçin.',
    'Düzgün mobil və ya şəhər nömrəsi daxil edin (məs: 050 123 45 67, 012 345 67 89).',
    'Adda təhqiredici və ya uyğunsuz söz ola bilməz.',
  ]) {
    await expect(page.getByText(message).first(), message).toBeVisible();
  }
  expect(calls.count(), 'nothing sent while anything is wrong').toBe(0);

  await fillPriceMileageCity(page, CAMRY);
  await fillContact(page, 'Rauf Məmmədov', localPhone(205));
  await publishAndConfirm(page);
  expect(calls.count()).toBe(1);
  expect((await myNewestListing(page)).contactName).toBe('Rauf Məmmədov');
});

test('REAL-WRG-006 — a guest closes the sign-in dialog: nothing is created, the form stays; publishing again creates it once', async ({ page }) => {
  const phone = localPhone(206);
  await page.goto('/elanlar/yarat');
  await fillVehicle(page, SPORTAGE);
  await uploadRealPhotos(page, SPORTAGE.photos.slice(0, 3));
  await fillPriceMileageCity(page, SPORTAGE);
  await fillDescription(page, SPORTAGE.description);
  await fillContact(page, 'Aysel Kərimova', phone);
  const calls = watchCreateCalls(page);

  await publishButton(page).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect(calls.count()).toBe(0);
  await expect(page.locator('#listing-section-photos img[src^="http"]')).toHaveCount(3);
  await expect(page.locator('#listing-section-contact').getByLabel('Adınız')).toHaveValue('Aysel Kərimova');

  await publishButton(page).click();
  await passPublishOtp(page, phone);
  await expect(page.getByRole('heading', { name: 'Elan yaradıldı' })).toBeVisible({ timeout: 60_000 });
  expect(calls.count()).toBe(1);
  expect((await getMyLatestListing(page)).status).toBe('PENDING_REVIEW');
});

test('REAL-WRG-007 — "Elan yayımla" pressed twice in a row creates one listing', async ({ page }) => {
  await signIn(page, 207);
  const before = await myListingTotal(page);
  await fillVehicle(page, CAMRY);
  await uploadRealPhotos(page, CAMRY.photos.slice(0, 3));
  await fillPriceMileageCity(page, CAMRY);
  await fillContact(page, 'Rauf Məmmədov');
  const calls = watchCreateCalls(page);

  await publishButton(page).dblclick();
  await expect(page.getByRole('heading', { name: 'Elan yaradıldı' })).toBeVisible({ timeout: 60_000 });
  await page.waitForTimeout(2_000);
  expect(calls.count(), 'POST /api/cars sent').toBe(1);
  expect(await myListingTotal(page)).toBe(before + 1);
});
