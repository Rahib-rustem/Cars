import { expect, test, type Page } from '@playwright/test';
import {
  CREATE_LISTING_PHOTOS,
  fillAndPublishDealerListing,
  fillVehicleDetailsUpToMedia,
  getMyLatestListing,
  publishButton,
  uniqueMileage,
  watchCreateCalls,
} from '../public/helpers/createListingFlow';
import { listingBody, ownListing, postListing, uploadThreePhotos } from '../public/helpers/listingApi';
import { open, sessionOf } from './session';

/**
 * A salon publishes — LISTING-DLR-*, LISTING-ORD-*, docs/flows/create-listing/CASES.md.
 * Seeded salon (scripts/seed/test-dealer.py): "Avtoline Test Motors", ACTIVE showroom, not an
 * official representative, phone = the owner's number.
 */

const SALON = 'Avtoline Test Motors';
/** dealers.phone of the seeded salon = the owner's number (dealer.setup.ts DEALER.owner — not imported: it registers the setup test). */
const SALON_PHONE = '+994500000101';
const photoInput = (page: Page) => page.locator('input[type="file"][accept="image/jpeg,image/png,image/webp"]');

async function readyDealerForm(page: Page, path = '/dashboard/create') {
  await open(page, path);
  await fillVehicleDetailsUpToMedia(page, { mileage: uniqueMileage() });
  await photoInput(page).setInputFiles(CREATE_LISTING_PHOTOS);
  await expect(page.locator('#listing-section-photos img')).toHaveCount(3, { timeout: 60_000 });
  await expect(page.getByText('Yüklənir…')).toHaveCount(0, { timeout: 60_000 });
}

test.describe('salon owner', () => {
  test.use({ storageState: sessionOf('owner') });
  test.setTimeout(180_000);

  test('LISTING-DLR-001 — the listing carries the salon\'s name, number and Salon badge; the contact fields are locked', async ({ page }) => {
    const calls = watchCreateCalls(page);
    await readyDealerForm(page);
    await expect(page.getByLabel('Adınız *')).toBeDisabled();
    await expect(page.getByLabel('Mobil nömrə *')).toBeDisabled();
    await expect(page.getByText('Salon adı elan üzrə dəyişdirilə bilmir.').first()).toBeVisible();

    await expect(page.getByText('İrəliləyiş: 5/5')).toBeVisible();
    await publishButton(page).click();
    await expect(page.getByRole('heading', { name: 'Elan yaradıldı' })).toBeVisible({ timeout: 20_000 });
    await page.getByRole('button', { name: 'Anladım' }).click();
    await expect(page).toHaveURL(/\/dashboard\/listings$/, { timeout: 30_000 });
    expect(calls.count()).toBe(1);

    const stored = await ownListing(page.request, (await getMyLatestListing(page, 'dashboard')).id);
    expect(stored.status).toBe('PENDING_REVIEW');
    expect(stored.contactName).toBe(SALON);
    expect(stored.contactPhone).toBe(SALON_PHONE);
    expect(stored.dealerName).toBe(SALON);
    expect(stored.hasShowroom).toBe(true);
    expect(stored.isOfficial).toBe(false);
    expect(stored.availableByOrder).toBe(false);
  });

  test('LISTING-DLR-002 — the locked name field shows the salon name the listing will carry', async ({ page }) => {
    // FLOW §9 #1 (fixed 2026-11-27): the field used to read the owner's own name from the session.
    await readyDealerForm(page);
    await expect(page.getByLabel('Adınız *')).toHaveValue(SALON);
  });

  test('LISTING-DLR-009 — the info note names the active salon\'s own limits (50/200/50), not 5/10/5 alone', async ({ page }) => {
    // FLOW §9 #5 (fixed 2026-11-28): a salon read the private seller's numbers.
    await open(page, '/elanlar/yarat');
    await page.getByRole('button', { name: 'Elan yerləşdirmə haqqında' }).click();
    const note = page.getByRole('note', { name: 'Elan yerləşdirmə haqqında' });
    await expect(note.getByText(/Aktiv salon: saatda 50, gündə 200 yeni elan; eyni anda ən çox 50 gözləmədə\./)).toBeVisible();
  });

  test('LISTING-DLR-003 — a client that sends another name, number or the Rəsmi badge is overruled by the server', async ({ page }) => {
    const res = await postListing(page.request, listingBody(await uploadThreePhotos(page.request), {
      contactName: 'Saxta Ad', contactPhone: '+994551112233', isOfficial: true, vinVerified: true,
    }));
    expect(res.status(), await res.text()).toBe(200);
    const stored = await ownListing(page.request, (await res.json()).id);
    expect(stored.contactName).toBe(SALON);
    expect(stored.contactPhone).toBe(SALON_PHONE);
    expect(stored.isOfficial).toBe(false);
    expect(stored.vinVerified).toBe(false);
    expect(stored.hasShowroom).toBe(true);
  });

  test('LISTING-DLR-005 — publishing from /elanlar/yarat also lands a dealer on /dashboard/listings', async ({ page }) => {
    await readyDealerForm(page, '/elanlar/yarat');
    await publishButton(page).click();
    await expect(page.getByRole('heading', { name: 'Elan yaradıldı' })).toBeVisible({ timeout: 20_000 });
    await page.getByRole('button', { name: 'Anladım' }).click();
    await expect(page).toHaveURL(/\/dashboard\/listings$/, { timeout: 30_000 });
  });

  test('LISTING-ORD-001 — by-order with 7 photos: no city, customs origin OTHER, no Salon badge', async ({ page }) => {
    await fillAndPublishDealerListing(page, { availableByOrder: true, mileage: uniqueMileage() });
    const stored = await ownListing(page.request, (await getMyLatestListing(page, 'dashboard')).id);
    expect(stored.availableByOrder).toBe(true);
    expect(stored.location ?? null).toBeNull();
    expect(stored.customsOrigin).toBe('OTHER');
    expect(stored.customsIncluded).toBe(false);
    expect(stored.transportIncluded).toBe(true);
    expect(stored.hasShowroom).toBe(false);
    expect(stored.isOfficial).toBe(false);
    expect(stored.media.filter((m: { mediaType: string }) => m.mediaType === 'IMAGE')).toHaveLength(7);
  });

  test('LISTING-ORD-002 — ticking Sifarişlə removes the city question', async ({ page }) => {
    await readyDealerForm(page);
    await expect(page.locator('#listing-section-location')).toBeVisible();
    await page.getByLabel('Sifarişlə').check();
    await expect(page.locator('#listing-section-location')).toHaveCount(0);
    await expect(page.locator('#listing-section-order-costs')).toBeVisible();
  });

  test('LISTING-ORD-003 — the server refuses by-order with fewer than 7 photos', async ({ page }) => {
    const res = await postListing(page.request, listingBody(await uploadThreePhotos(page.request), {
      availableByOrder: true, customsOrigin: 'OTHER', location: undefined,
    }));
    expect(res.status()).toBe(400);
    expect((await res.json()).code).toBe('listing.order_min_photos');
  });

  test('LISTING-ORD-004 — by-order with 3 photos: the form says 7 are needed and sends nothing', async ({ page }) => {
    const calls = watchCreateCalls(page);
    await readyDealerForm(page);
    await page.getByLabel('Sifarişlə').check();
    await publishButton(page).click();
    expect(calls.count()).toBe(0);
    // FLOW §9 #2 (fixed 2026-11-27): the message used to be the generic "Minimum 3, maksimum 25 şəkil".
    await expect(page.getByText('Sifarişlə elan üçün 7–25 şəkil əlavə edin.', { exact: true })).toHaveCount(1);
    await expect(page.getByText(/Minimum 3/)).toHaveCount(0);
  });
});

test.describe('salon staff member', () => {
  test.use({ storageState: sessionOf('staff') });
  test.setTimeout(180_000);

  test('LISTING-DLR-004 — a staff member publishes for the salon; the listing records who made it', async ({ page }) => {
    await readyDealerForm(page);
    await publishButton(page).click();
    await expect(page.getByRole('heading', { name: 'Elan yaradıldı' })).toBeVisible({ timeout: 20_000 });

    // createdByName is filled only by the dashboard list (DashboardService), not by GET /api/cars/{id}
    const row = await getMyLatestListing(page, 'dashboard') as { id: number; createdByName?: string };
    expect(row.createdByName ?? '').toContain('Murad');
    const stored = await ownListing(page.request, row.id);
    expect(stored.dealerName).toBe(SALON);
    expect(stored.contactName).toBe(SALON);
  });
});
