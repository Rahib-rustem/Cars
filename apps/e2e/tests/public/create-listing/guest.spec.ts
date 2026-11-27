import { expect, test, type Page } from '@playwright/test';
import { fillVehicleDetailsUpToMedia, publishButton, uniqueMileage, watchCreateCalls } from '../helpers/createListingFlow';
import { ownListing } from '../helpers/listingApi';
import { VALID_PHOTOS, uploadPhotos } from '../../support/media';

/**
 * A guest fills /elanlar/yarat and signs in only at publish — LISTING-GST-*,
 * docs/flows/create-listing/CASES.md. The basic guest publish (draft-scoped uploads, OTP, pending
 * listing) is LISTING-GST-001 in ../create-listing-edge-cases.spec.ts; these are the paths around it.
 */

const randomPhone = () => `050${Math.floor(1_000_000 + Math.random() * 8_999_999)}`;

async function fillAsGuest(page: Page, contactPhone: string) {
  await page.goto('/elanlar/yarat');
  await fillVehicleDetailsUpToMedia(page, { mileage: uniqueMileage() });
  await expect(page.getByText('Elanı yayımlamaq üçün mobil nömrəniz və SMS kodu tələb olunacaq.')).toBeVisible();
  await uploadPhotos(page, VALID_PHOTOS);
  await page.getByLabel('Adınız *').fill('Qonaq Satıcı');
  await page.getByLabel('Mobil nömrə *').fill(contactPhone);
}

async function requestOtp(page: Page, phone: string) {
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByText('Mobil nömrə ilə təsdiq')).toBeVisible({ timeout: 10_000 });
  await dialog.getByLabel('Mobil nömrə', { exact: true }).fill(phone);
  await dialog.getByRole('button', { name: 'Kod al' }).click();
  await expect(dialog.getByLabel('Kod rəqəmi 1 / 6')).toBeVisible({ timeout: 15_000 });
  return dialog;
}

test.describe('create-listing — guest', () => {
  test.setTimeout(150_000);

  test('LISTING-GST-002 — a guest never calls the signed-in price check (no 401 → /login that would lose the form)', async ({ page }) => {
    const assessments: string[] = [];
    page.on('request', (req) => {
      if (req.url().includes('/api/cars/price-assessment')) assessments.push(req.url());
    });
    await fillAsGuest(page, '0501234590');
    // the price was typed before the photo uploads, which take far longer than the 450 ms debounce
    await expect(page).toHaveURL(/\/elanlar\/yarat/);
    expect(assessments).toEqual([]);
  });

  test('LISTING-GST-003 — closing the sign-in window keeps the whole form and creates nothing; publish reopens it', async ({ page }) => {
    const calls = watchCreateCalls(page);
    await fillAsGuest(page, '0501234591');

    await publishButton(page).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByText('Mobil nömrə ilə təsdiq')).toBeVisible({ timeout: 10_000 });
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();

    await expect(page.locator('input[inputmode="numeric"]').nth(0)).toHaveValue(/25\s?000/);
    await expect(page.getByLabel('Adınız *')).toHaveValue('Qonaq Satıcı');
    await expect(page.locator('#listing-section-photos img')).toHaveCount(VALID_PHOTOS.length);
    expect(calls.count()).toBe(0);

    await publishButton(page).click();
    await expect(page.getByRole('dialog').getByText('Mobil nömrə ilə təsdiq')).toBeVisible({ timeout: 10_000 });
  });

  test('LISTING-GST-004 — a wrong SMS code is refused in the window, nothing is published', async ({ page }) => {
    const calls = watchCreateCalls(page);
    await fillAsGuest(page, '0501234592');
    await publishButton(page).click();
    const dialog = await requestOtp(page, randomPhone());

    // the stand echoes the real code into the boxes (OTP_EXPOSE_CODE) — replace every digit with another
    for (let i = 1; i <= 6; i += 1) {
      const box = dialog.getByLabel(`Kod rəqəmi ${i} / 6`);
      const current = Number((await box.inputValue()) || '0');
      await box.fill(String((current + 1) % 10));
    }
    await dialog.getByRole('button', { name: 'Təsdiq et' }).click();

    await expect(dialog.getByText('Kod yanlışdır. Yenidən cəhd edin.')).toBeVisible({ timeout: 10_000 });
    await expect(dialog).toBeVisible();
    expect(calls.count()).toBe(0);
  });

  test('LISTING-GST-005 — after OTP the listing is the new account\'s, and it shows the typed contact number, not the verified one', async ({ page }) => {
    const otpPhone = randomPhone();
    const typedContact = '0557001122';
    await fillAsGuest(page, typedContact);
    await publishButton(page).click();
    const dialog = await requestOtp(page, otpPhone);
    await dialog.getByRole('button', { name: 'Təsdiq et' }).click();

    await expect(page.getByRole('heading', { name: 'Elan yaradıldı' })).toBeVisible({ timeout: 30_000 });
    await page.getByRole('button', { name: 'Anladım' }).click();
    await expect(page).toHaveURL(/\/account$/, { timeout: 20_000 });

    const mine = await (await page.request.get('/api/account/listings?size=1&page=0&sort=createdAt,desc')).json();
    expect(mine.totalElements).toBe(1);
    const stored = await ownListing(page.request, mine.content[0].id);
    expect(stored.status).toBe('PENDING_REVIEW');
    // FLOW §8 open risk: a private seller's contact number is not tied to the verified one
    expect(stored.contactPhone).toBe('+994557001122');
    expect(stored.ownerPhone).toBe(`+994${otpPhone.slice(1)}`);
    // the guest's draft uploads now belong to the listing
    expect(stored.media.filter((m: { mediaType: string }) => m.mediaType === 'IMAGE')).toHaveLength(VALID_PHOTOS.length);
  });
});
