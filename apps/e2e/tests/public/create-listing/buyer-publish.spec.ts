import { expect, request, test, type Page } from '@playwright/test';
import { authenticateBuyer } from '../helpers/auth';
import {
  duplicateListingPhotos,
  fillVehicleDetailsUpToMedia,
  publishButton,
  uniqueMileage,
  watchCreateCalls,
} from '../helpers/createListingFlow';
import { ownListing } from '../helpers/listingApi';
import { VALID_PHOTOS as photos, photoInput, photoTiles, uploadPhotos } from '../../support/media';

/**
 * A signed-in private seller publishes through /elanlar/yarat — LISTING-PUB-*, LISTING-PRC-*,
 * docs/flows/create-listing/CASES.md. Each case checks what the user sees AND what the server
 * stored (owner view of GET /api/cars/{id}), not only that a modal appeared.
 */

async function latestOwnListingId(page: Page): Promise<number> {
  const res = await page.request.get('/api/account/listings?size=1&page=0&sort=createdAt,desc');
  expect(res.ok()).toBeTruthy();
  const first = (await res.json()).content[0];
  expect(first, 'the new listing is in the seller\'s own list').toBeTruthy();
  return first.id;
}

async function fillContact(page: Page, name: string, phone: string) {
  await page.getByLabel('Adınız *').fill(name);
  await page.getByLabel('Mobil nömrə *').fill(phone);
}

async function publishAndCloseResult(page: Page) {
  await publishButton(page).click();
  const heading = page.getByRole('heading', { name: 'Elan yaradıldı' });
  await expect(heading).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText('yoxlama üçün göndərildi', { exact: false })).toBeVisible();
  await page.getByRole('button', { name: 'Anladım' }).click();
}

test.describe('private seller — publish at 1280', () => {
  test.setTimeout(120_000);

  test('LISTING-PUB-001 — the full form publishes once, lands pending, and stores exactly what was entered', async ({ page }) => {
    await authenticateBuyer(page);
    const calls = watchCreateCalls(page);
    const mileage = uniqueMileage();
    await page.goto('/elanlar/yarat');

    await expect(page.getByText('İrəliləyiş: 0/5')).toBeVisible();
    await fillVehicleDetailsUpToMedia(page, { price: '25000', mileage });
    await uploadPhotos(page, photos);
    // LISTING-ORD-005: a private seller is never offered "Sifarişlə"
    await expect(page.getByLabel('Sifarişlə')).toHaveCount(0);
    await fillContact(page, 'Elvin Məmmədov', '0501234567');

    // LISTING-UI-003: the review card only appears once everything is valid
    await expect(page.getByRole('heading', { name: 'Yoxlama' })).toBeVisible();
    await expect(page.getByText('İrəliləyiş: 5/5')).toBeVisible();

    await publishAndCloseResult(page);
    // LISTING-PUB-005: a private seller goes to /account, the new listing shows as under review
    await expect(page).toHaveURL(/\/account$/, { timeout: 20_000 });
    await expect(page.getByText('Yoxlanılır').first()).toBeVisible({ timeout: 20_000 });
    expect(calls.count()).toBe(1);

    const stored = await ownListing(page.request, await latestOwnListingId(page));
    expect(stored.status).toBe('PENDING_REVIEW');
    expect(stored.slug).toMatch(new RegExp(`^${stored.id}-`));
    expect(stored.make).toBe('Toyota');
    expect(Number(stored.price)).toBe(25000);
    expect(stored.priceCurrency).toBe('AZN');
    expect(stored.mileage).toBe(Number(mileage));
    expect(stored.condition).toBe('USED');
    expect(stored.location).toBe('Bakı');
    expect(stored.color).toBeTruthy();
    expect(stored.generationId).toBeTruthy();
    expect(stored.contactName).toBe('Elvin Məmmədov');
    expect(stored.contactPhone).toBe('+994501234567');
    // a private seller never gets the salon/official/VIN badges, whatever the form sends
    expect(stored.hasShowroom).toBe(false);
    expect(stored.isOfficial).toBe(false);
    expect(stored.vinVerified).toBe(false);
    expect(stored.availableByOrder).toBe(false);
    const images = stored.media.filter((m: { mediaType: string }) => m.mediaType === 'IMAGE');
    expect(images).toHaveLength(3);
    expect(images.map((m: { displayOrder: number }) => m.displayOrder)).toEqual([0, 1, 2]);
    expect(stored.primaryImageUrl).toBe(images[0].url);

    // LISTING-PUB-006: not public before moderation — an anonymous visitor gets 404
    const anon = await request.newContext({ baseURL: new URL(page.url()).origin });
    const publicView = await anon.get(`/api/cars/slug/${stored.slug}`);
    expect(publicView.status()).toBe(404);
    await anon.dispose();
  });

  test('LISTING-PRC-001 — currency, VIN, condition flags, badges and description reach the server as chosen', async ({ page }) => {
    await authenticateBuyer(page);
    await page.goto('/elanlar/yarat');
    await fillVehicleDetailsUpToMedia(page, { price: '18500', mileage: uniqueMileage() });

    await page.getByRole('group', { name: 'Valyuta' }).getByRole('button', { name: 'USD', exact: true }).click();
    // typed lower-case with spaces and a dash — the form normalises, the server stores upper-case
    await page.getByLabel('VIN-kod (İstəyə bağlı)').fill('jtd bu4ee9-a0123456');
    await expect(page.getByLabel('VIN-kod (İstəyə bağlı)')).toHaveValue('JTDBU4EE9A0123456');
    await page.getByRole('button', { name: /^Rənglənib/ }).click();
    await page.getByRole('checkbox', { name: 'Kreditlə' }).check();
    await page.getByRole('checkbox', { name: 'Barter mümkündür' }).check();
    const editor = page.locator('[contenteditable="true"]').first();
    await editor.click();
    await editor.pressSequentially('Tək sahibdən, servis kitabçası var.');

    await uploadPhotos(page, photos);
    await fillContact(page, 'Nigar Həsənova', '0557654321');
    await publishAndCloseResult(page);

    const stored = await ownListing(page.request, await latestOwnListingId(page));
    expect(Number(stored.price)).toBe(18500);
    expect(stored.priceCurrency).toBe('USD');
    expect(stored.vin).toBe('JTDBU4EE9A0123456');
    expect(stored.painted).toBe(true);
    expect(stored.hasHit).toBe(false);
    expect(stored.creditAvailable).toBe(true);
    expect(stored.barterPossible).toBe(true);
    expect(stored.description).toContain('Tək sahibdən, servis kitabçası var.');
    expect(stored.contactPhone).toBe('+994557654321');
  });

  test('LISTING-PUB-004 — a removed photo is not stored, and the photo marked "Əsas şəkil" becomes the cover', async ({ page }) => {
    await authenticateBuyer(page);
    await page.goto('/elanlar/yarat');
    await fillVehicleDetailsUpToMedia(page, { mileage: uniqueMileage() });

    const four = duplicateListingPhotos(4);
    await photoInput(page).setInputFiles(four);
    await expect(photoTiles(page)).toHaveCount(4, { timeout: 60_000 });
    await expect(page.getByText('Yüklənir…')).toHaveCount(0, { timeout: 60_000 });
    const before = await photoTiles(page).evaluateAll((imgs) => (imgs as HTMLImageElement[]).map((i) => i.src));
    const fileOf = (url: string) => url.split('?')[0].split('/').pop();

    await page.getByRole('button', { name: 'Sil' }).nth(1).click();
    await expect(photoTiles(page)).toHaveCount(3);
    // the last tile → cover
    await page.getByRole('button', { name: 'Əsas şəkil et' }).last().click();

    await fillContact(page, 'Rəşad Quliyev', '0701112233');
    await publishAndCloseResult(page);

    const stored = await ownListing(page.request, await latestOwnListingId(page));
    const storedFiles = stored.media
      .filter((m: { mediaType: string }) => m.mediaType === 'IMAGE')
      .map((m: { url: string }) => fileOf(m.url));
    expect(storedFiles).toHaveLength(3);
    expect(storedFiles).not.toContain(fileOf(before[1]));
    expect(fileOf(stored.primaryImageUrl)).toBe(fileOf(before[3]));
  });
});

test.describe('private seller — publish on a phone (390 × 844)', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  test.setTimeout(120_000);

  test('LISTING-PUB-002 — the sticky bottom bar publishes; the desktop button is hidden', async ({ page }) => {
    await authenticateBuyer(page);
    const calls = watchCreateCalls(page);
    await page.goto('/elanlar/yarat');
    await fillVehicleDetailsUpToMedia(page, { mileage: uniqueMileage() });
    await uploadPhotos(page, photos);
    await fillContact(page, 'Aysel Kərimova', '0509998877');

    // both buttons are in the DOM; the desktop one is display:none on a phone, which takes it out
    // of the accessibility tree — so the role query sees one, the DOM query sees two
    await expect(page.locator('button', { hasText: 'Elan yayımla' })).toHaveCount(2);
    await expect(page.getByRole('button', { name: 'Elan yayımla', exact: true })).toHaveCount(1);
    await expect(page.locator('div.fixed.bottom-0').getByRole('button', { name: 'Elan yayımla' })).toBeVisible();
    // the same line shows in the progress header and in the sticky bar — the bar is what a phone user reads
    await expect(page.locator('div.fixed.bottom-0').getByText('Bütün məlumatlar daxil edildi. Elanı dərc edə bilərsiniz.')).toBeVisible();
    // nothing on the page scrolls sideways at phone width
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);

    await publishAndCloseResult(page);
    await expect(page).toHaveURL(/\/account$/, { timeout: 20_000 });
    expect(calls.count()).toBe(1);
  });
});
