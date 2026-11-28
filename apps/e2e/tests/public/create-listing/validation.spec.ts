import { expect, test, type Page } from '@playwright/test';
import { authenticateBuyer } from '../helpers/auth';
import { fillVehicleDetailsUpToMedia, publishButton, uniqueMileage, watchCreateCalls } from '../helpers/createListingFlow';
import { VALID_PHOTOS, uploadPhotos } from '../../support/media';

/**
 * Client validation of /elanlar/yarat — LISTING-VAL-*, docs/flows/create-listing/CASES.md.
 *
 * Before 2026-11-25 these cases asserted only "the success modal is not visible" right after the
 * click — true at that instant whatever happens next (the request had not even returned), so
 * they passed even when the listing was published. The "negative price" case typed "-500", which
 * the price field turns into "500": a valid price. Now each case asserts the exact message the
 * user reads AND that no POST /api/cars left the page.
 */

const MSG = {
  color: 'Rəngi seçin.',
  price: 'Düzgün qiymət daxil edin.',
  mileage: 'Yürüşü daxil edin.',
  city: 'Şəhəri seçin.',
  name: 'Adınızı daxil edin.',
  nameProfane: 'Adda təhqiredici və ya uyğunsuz söz ola bilməz.',
  phone: 'Düzgün mobil və ya şəhər nömrəsi daxil edin (məs: 050 123 45 67, 012 345 67 89).',
  vin: 'VIN kod 17 simvol olmalıdır (I, O, Q hərfləri olmadan).',
  newCondition: '0 km olan yeni avtomobil qəzalı, rənglənmiş və ya hissə üçün ola bilməz.',
  photos: 'Minimum 3, maksimum 25 şəkil əlavə edin.',
} as const;

const nameInput = (page: Page) => page.getByLabel('Adınız *');
const phoneInput = (page: Page) => page.getByLabel('Mobil nömrə *');

test.describe('create-listing — client validation', () => {
  test.setTimeout(120_000);

  test('LISTING-VAL-001 — before the vehicle is chosen there is nothing to publish: no media, price or publish block', async ({ page }) => {
    await authenticateBuyer(page);
    await page.goto('/elanlar/yarat');
    await expect(page.getByRole('heading', { name: 'Elan yerləşdir' })).toBeVisible();
    await expect(page.getByPlaceholder('Marka axtar...')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Elan yayımla', exact: true })).toHaveCount(0);
    await expect(page.locator('#listing-section-photos')).toHaveCount(0);
    await expect(page.locator('#listing-section-contact')).toHaveCount(0);

    await fillVehicleDetailsUpToMedia(page, { skip: ['color', 'price', 'mileage', 'city'] });
    await expect(page.locator('#listing-section-photos')).toBeVisible();
    await expect(publishButton(page)).toBeVisible();
  });

  test('LISTING-VAL-002…008 — every unanswered required field shows its own message and nothing is sent', async ({ page }) => {
    await authenticateBuyer(page);
    const calls = watchCreateCalls(page);
    await page.goto('/elanlar/yarat');
    await fillVehicleDetailsUpToMedia(page, { skip: ['color', 'price', 'mileage', 'city'] });
    // the session prefills the phone — clear it to leave the contact block empty
    await nameInput(page).fill('');
    await phoneInput(page).fill('');

    await publishButton(page).click();

    for (const message of [MSG.color, MSG.price, MSG.mileage, MSG.city, MSG.name, MSG.phone, MSG.photos]) {
      await expect(page.getByText(message, { exact: true }).first(), message).toBeVisible();
    }
    // a contact error scrolls the contact block into view (CreateListingView.handlePublishClick)
    await expect(page.locator('#listing-section-contact')).toBeInViewport({ timeout: 5_000 });
    expect(calls.count()).toBe(0);
  });

  test('LISTING-VAL-009…011, 013 — price 0, a minus sign, a bad phone, a bad VIN and an insulting name are refused', async ({ page }) => {
    await authenticateBuyer(page);
    const calls = watchCreateCalls(page);
    await page.goto('/elanlar/yarat');
    await fillVehicleDetailsUpToMedia(page, { price: '0', mileage: uniqueMileage() });

    // LISTING-VAL-013: the price field keeps digits only — a minus can never be typed
    const price = page.locator('input[inputmode="numeric"]').nth(0);
    await price.fill('-500');
    await expect(price).toHaveValue('500');
    await price.fill('0');

    await page.getByLabel('VIN-kod (İstəyə bağlı)').fill('NOT-A-VALID-VIN');
    await uploadPhotos(page, VALID_PHOTOS);
    await nameInput(page).fill('Axmaq Insan');
    await phoneInput(page).fill('123');

    await publishButton(page).click();

    for (const message of [MSG.price, MSG.vin, MSG.nameProfane, MSG.phone]) {
      await expect(page.getByText(message, { exact: true }).first(), message).toBeVisible();
    }
    expect(calls.count()).toBe(0);
  });

  test('LISTING-VAL-014 — 0 km (new) with "Vuruğu var" is refused with the reason', async ({ page }) => {
    await authenticateBuyer(page);
    const calls = watchCreateCalls(page);
    await page.goto('/elanlar/yarat');
    await fillVehicleDetailsUpToMedia(page, { mileage: '0' });
    await page.getByRole('button', { name: /^Vuruğu var/ }).click();
    await uploadPhotos(page, VALID_PHOTOS);
    await nameInput(page).fill('Test Yeni');
    await phoneInput(page).fill('0501234574');

    await publishButton(page).click();

    await expect(page.getByText(MSG.newCondition, { exact: true })).toBeVisible();
    expect(calls.count()).toBe(0);
  });

  test('LISTING-VAL-017 — a description over 4000 characters: the counter and the reason, nothing sent', async ({ page }) => {
    // FLOW §9 #7 (fixed 2026-11-28): the form had no limit and the server's 400 did not name the field.
    test.setTimeout(120_000);
    await authenticateBuyer(page);
    const calls = watchCreateCalls(page);
    await page.goto('/elanlar/yarat');
    await fillVehicleDetailsUpToMedia(page, { mileage: uniqueMileage() });
    await uploadPhotos(page, VALID_PHOTOS);
    await nameInput(page).fill('Test Uzun Təsvir');
    await phoneInput(page).fill('0501234571');
    const editor = page.locator('#listing-section-description [contenteditable="true"]');
    await editor.fill('a'.repeat(4001)); // + <p></p> = 4008 characters, as the server counts them
    const counter = page.getByTestId('listing-description-counter');
    await expect(counter).toHaveText('4008 / 4000 simvol (format daxil)');

    await publishButton(page).click();

    await expect(page.getByText('Təsvir çox uzundur: ən çox 4000 simvol (format daxil). Mətni qısaldın.')).toBeVisible();
    await expect(page.locator('#listing-section-description')).toBeInViewport();
    expect(calls.count()).toBe(0);

    // shortened under the limit → the message goes and publish goes through
    await editor.fill('Təmiz, qəzasız maşın.');
    await expect(page.getByText(/Təsvir çox uzundur/)).toHaveCount(0);
    await publishButton(page).click();
    await expect(page.getByRole('heading', { name: 'Elan yaradıldı' })).toBeVisible({ timeout: 30_000 });
    expect(calls.count()).toBe(1);
  });

  test('LISTING-VAL-012 — fewer than 3 photos: one clear message, nothing sent', async ({ page }) => {
    // FLOW §9 #3 (fixed 2026-11-27): the form and Step3Media both rendered the same alert — two red boxes.
    await authenticateBuyer(page);
    const calls = watchCreateCalls(page);
    await page.goto('/elanlar/yarat');
    await fillVehicleDetailsUpToMedia(page, { mileage: uniqueMileage() });
    await uploadPhotos(page, VALID_PHOTOS.slice(0, 2));
    await nameInput(page).fill('Test İki Şəkil');
    await phoneInput(page).fill('0501234570');

    await publishButton(page).click();

    await expect(page.getByText(MSG.photos, { exact: true }).first()).toBeVisible();
    expect(calls.count()).toBe(0);
    await expect(page.getByText(MSG.photos, { exact: true })).toHaveCount(1);
  });

  test('LISTING-VAL-015 — fixing the one wrong field clears its message and the same form then publishes', async ({ page }) => {
    await authenticateBuyer(page);
    const calls = watchCreateCalls(page);
    await page.goto('/elanlar/yarat');
    await fillVehicleDetailsUpToMedia(page, { mileage: uniqueMileage(), skip: ['city'] });
    await uploadPhotos(page, VALID_PHOTOS);
    await nameInput(page).fill('Test Düzəliş');
    await phoneInput(page).fill('0501234575');

    await publishButton(page).click();
    await expect(page.getByText(MSG.city, { exact: true })).toBeVisible();
    // a price-block error scrolls the price block into view
    await expect(page.locator('#listing-section-price').first()).toBeInViewport({ timeout: 5_000 });

    await page.locator('#listing-section-location').getByRole('button', { name: 'Şəhər seçin' }).click();
    await page.getByRole('button', { name: 'Bakı', exact: true }).first().click();
    await expect(page.getByText(MSG.city, { exact: true })).toHaveCount(0);

    await publishButton(page).click();
    await expect(page.getByRole('heading', { name: 'Elan yaradıldı' })).toBeVisible({ timeout: 20_000 });
    expect(calls.count()).toBe(1);
  });
});
