import { expect, test, type Page } from '@playwright/test';
import { authenticateBuyer } from '../helpers/auth';
import { fillVehicleDetailsUpToMedia, publishButton, uniqueMileage, watchCreateCalls } from '../helpers/createListingFlow';
import { myListingCount } from '../helpers/listingApi';
import { VALID_PHOTOS, uploadPhotos } from '../../support/media';

/**
 * Screen states around publishing — LISTING-UI-*, docs/flows/create-listing/CASES.md: loading,
 * double click, network loss, a server refusal shown with its real cause, clearing a step,
 * the info note, and the contact prefill a first listing leaves for the next one.
 */

async function readyToPublish(page: Page, contact = { name: 'Test Vəziyyət', phone: '0501239876' }) {
  await page.goto('/elanlar/yarat');
  await fillVehicleDetailsUpToMedia(page, { mileage: uniqueMileage() });
  await uploadPhotos(page, VALID_PHOTOS);
  await page.getByLabel('Adınız *').fill(contact.name);
  await page.getByLabel('Mobil nömrə *').fill(contact.phone);
  await expect(page.getByText('İrəliləyiş: 5/5')).toBeVisible();
}

test.describe('create-listing — screen states', () => {
  test.setTimeout(120_000);

  test('LISTING-UI-001 — a double click on publish sends one request and creates one listing', async ({ page }) => {
    await authenticateBuyer(page);
    const calls = watchCreateCalls(page);
    await readyToPublish(page);

    await publishButton(page).dblclick();
    await expect(page.getByRole('heading', { name: 'Elan yaradıldı' })).toBeVisible({ timeout: 20_000 });
    expect(calls.count()).toBe(1);
    expect(await myListingCount(page.request)).toBe(1);
  });

  test('LISTING-UI-002 — while publishing the button shows it is busy', async ({ page }) => {
    await authenticateBuyer(page);
    await readyToPublish(page);
    let release!: () => void;
    const held = new Promise<void>((resolve) => { release = resolve; });
    await page.route('**/api/cars', async (route) => {
      if (route.request().method() !== 'POST') return route.fallback();
      await held;
      return route.continue();
    });

    await publishButton(page).click();
    await expect(publishButton(page)).toBeDisabled();
    release();
    await expect(page.getByRole('heading', { name: 'Elan yaradıldı' })).toBeVisible({ timeout: 20_000 });
  });

  test('LISTING-UI-003 — the connection drops: the network message, the form intact, a retry publishes once', async ({ page }) => {
    await authenticateBuyer(page);
    await readyToPublish(page);
    await page.route('**/api/cars', (route) =>
      route.request().method() === 'POST' ? route.abort('failed') : route.fallback());

    await publishButton(page).click();
    await expect(page.getByText('Sorğu vaxtı bitdi və ya internet bağlantısı kəsildi. Yenidən cəhd edin.')).toBeVisible({ timeout: 15_000 });
    await expect(page.getByLabel('Adınız *')).toHaveValue('Test Vəziyyət');
    await expect(page.locator('#listing-section-photos img')).toHaveCount(VALID_PHOTOS.length);
    expect(await myListingCount(page.request)).toBe(0);

    await page.unroute('**/api/cars');
    await publishButton(page).click();
    await expect(page.getByRole('heading', { name: 'Elan yaradıldı' })).toBeVisible({ timeout: 20_000 });
    expect(await myListingCount(page.request)).toBe(1);
  });

  test('LISTING-UI-004 — a server refusal is shown with its real reason, not a generic error', async ({ page }) => {
    await authenticateBuyer(page);
    await readyToPublish(page);
    await page.route('**/api/cars', (route) => route.request().method() === 'POST'
      ? route.fulfill({ status: 409, contentType: 'application/json', body: JSON.stringify({ status: 409, code: 'listing.duplicate' }) })
      : route.fallback());

    await publishButton(page).click();
    await expect(page.getByText('Bu avtomobil üçün oxşar elan artıq mövcuddur.')).toBeVisible({ timeout: 15_000 });
    await expect(page.getByRole('heading', { name: 'Elan yaradıldı' })).toHaveCount(0);
    await expect(publishButton(page)).toBeEnabled();
  });

  test('LISTING-UI-005 — clearing the model resets every later step and hides the rest of the form', async ({ page }) => {
    await authenticateBuyer(page);
    await page.goto('/elanlar/yarat');
    await fillVehicleDetailsUpToMedia(page, { skip: ['price', 'mileage', 'city'] });
    await expect(page.locator('#listing-section-photos')).toBeVisible();

    const modelSection = page.locator('#listing-section-model');
    await modelSection.getByRole('button', { name: 'Seçimi ləğv et' }).click();

    await expect(page.locator('#listing-section-photos')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Elan yayımla', exact: true })).toHaveCount(0);
    await expect(page.locator('#listing-section-year').getByRole('button', { name: 'Seçimi ləğv et' })).toHaveCount(0);
    await expect(page.getByText('İrəliləyiş: 0/5')).toBeVisible();
  });

  test('LISTING-UI-006 — the info note opens with the rules and closes with Escape', async ({ page }) => {
    await authenticateBuyer(page);
    await page.goto('/elanlar/yarat');
    const info = page.getByRole('button', { name: 'Elan yerləşdirmə haqqında' });
    await info.click();
    const note = page.getByRole('note', { name: 'Elan yerləşdirmə haqqında' });
    await expect(note).toBeVisible();
    await expect(note.getByText('Limitlər: saatda 5, gündə 10 yeni elan; eyni anda ən çox 5 gözləmədə.')).toBeVisible();
    await expect(info).toHaveAttribute('aria-expanded', 'true');
    await page.keyboard.press('Escape');
    await expect(note).toBeHidden();
  });

  test('LISTING-UI-007 — the name used on the first listing is prefilled on the next one, with the verified phone', async ({ page }) => {
    const { phone } = await authenticateBuyer(page);
    await readyToPublish(page, { name: 'Səbinə Əliyeva', phone: '0501239870' });
    await publishButton(page).click();
    await expect(page.getByRole('heading', { name: 'Elan yaradıldı' })).toBeVisible({ timeout: 20_000 });
    await page.getByRole('button', { name: 'Anladım' }).click();
    await expect(page).toHaveURL(/\/account$/, { timeout: 20_000 });

    await page.goto('/elanlar/yarat');
    await fillVehicleDetailsUpToMedia(page, { mileage: uniqueMileage() });
    await expect(page.getByLabel('Adınız *')).toHaveValue('Səbinə Əliyeva');
    // the session phone (+99450…) is shown as 050 … — compare the digits
    const shown = (await page.getByLabel('Mobil nömrə *').inputValue()).replace(/\D/g, '');
    expect(shown.slice(-7)).toBe(phone.slice(-7));
  });
});
