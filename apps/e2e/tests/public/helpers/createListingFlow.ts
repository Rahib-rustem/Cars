import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { expect, type Page } from '@playwright/test';

const FIXTURES = path.resolve(__dirname, '../../fixtures');
// 960x720 (min edge must be ≥640 — packages/shared/src/media/constants.ts) with a
// high-frequency block-noise pattern so the blur/sharpness probe accepts them too.
export const CREATE_LISTING_PHOTOS = [1, 2, 3].map((i) => path.join(FIXTURES, `car-${i}-hires.jpg`));

/**
 * By-order listings need 7 photos — copies of the 3 fixtures, each with its own trailing bytes
 * after the JPEG end marker: same picture, different content hash, so the form's
 * "same photo twice" guard (Step3Media fileContentHash) doesn't drop the copies.
 */
export function duplicateListingPhotos(count: number): string[] {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'e2e-listing-photos-'));
  return Array.from({ length: count }, (_, i) => {
    const src = CREATE_LISTING_PHOTOS[i % CREATE_LISTING_PHOTOS.length];
    const dest = path.join(tmp, `car-${i + 1}.jpg`);
    fs.writeFileSync(dest, Buffer.concat([fs.readFileSync(src), Buffer.from(`e2e-copy-${i + 1}`)]));
    return dest;
  });
}

/** Accessible name of a SelectedChip's clear button — see ListingDetailsForm.tsx SelectedChip. */
const CLEAR_SELECTION_LABEL = 'Seçimi ləğv et';

/**
 * Cascading vehicle fields (year/body/generation/fuelType/…) sometimes auto-select
 * themselves after a short delay when there's exactly one option (see
 * useAutoSelectSingleOption.ts). So for each step we first wait for *either* the
 * picker or the resulting "selected chip" to show up, and only click a picker option
 * if the field isn't already filled.
 */
export async function pickFirstOption(page: Page, sectionId: string) {
  const section = page.locator(`#listing-section-${sectionId}`);
  await section.first().waitFor({ state: 'visible', timeout: 15000 });

  const alreadySelected = section.getByRole('button', { name: CLEAR_SELECTION_LABEL });
  const options = section.locator('button').filter({ hasNotText: CLEAR_SELECTION_LABEL });
  // wait until the step shows either its options or the chip of an earlier/auto selection
  await expect(alreadySelected.or(options.first())).toBeVisible({ timeout: 15000 });
  if (await alreadySelected.count()) return;

  // Exactly one option → useAutoSelectSingleOption picks it after AUTO_SELECT_DELAY_MS (480 ms).
  // Clicking inside that window toggled it back off when the timer fired (2026-10-23: 11 e2e
  // failures, the cascade stuck at "body"). Let the auto-select land; click only if it doesn't.
  if ((await options.count()) === 1) {
    try {
      await expect(alreadySelected).toBeVisible({ timeout: 3000 });
      return;
    } catch {
      /* no auto-select for this step — pick it ourselves */
    }
  }
  await options.first().click();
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

/**
 * Drives the picker cascade + price/mileage/city — everything before the media step.
 * Shared by the happy-path flow below and by tests that need a valid vehicle/price/location
 * but want to exercise media/contact validation on their own (invalid VIN, bad phone, etc.).
 */
/** A step the validation cases leave unanswered — docs/flows/create-listing/CASES.md LISTING-VAL-*. */
export type SkippedStep = 'color' | 'price' | 'mileage' | 'city';

export async function fillVehicleDetailsUpToMedia(
  page: Page,
  opts: { price?: string; mileage?: string; skip?: SkippedStep[] } = {},
): Promise<void> {
  const skip = new Set(opts.skip ?? []);
  await page.getByPlaceholder('Marka axtar...').fill('Toyota');
  await page.getByRole('button', { name: 'Toyota', exact: true }).click({ timeout: 30000 });

  await pickFirstOption(page, 'model');
  await pickFirstOption(page, 'year');
  await pickFirstOption(page, 'body');
  await pickFirstOption(page, 'generation');
  await pickFirstOption(page, 'fuelType');
  await pickFirstOption(page, 'drivetrain');
  await pickFirstOption(page, 'transmission');
  await maybePickModification(page);

  // The market step only mounts once a colour is picked — skipping colour skips it too.
  if (!skip.has('color')) {
    await pickFirstOption(page, 'color');
    await pickFirstOption(page, 'market');
  }

  // Price + mileage — the only two inputMode="numeric" inputs on the page.
  const numericInputs = page.locator('input[inputmode="numeric"]');
  if (!skip.has('price')) await numericInputs.nth(0).fill(opts.price ?? '25000');
  // keeps condition = USED by default
  if (!skip.has('mileage')) await numericInputs.nth(1).fill(opts.mileage ?? '50000');

  if (!skip.has('city')) {
    await page.locator('#listing-section-location').getByRole('button', { name: 'Şəhər seçin' }).click();
    await page.getByRole('button', { name: 'Bakı', exact: true }).first().click({ timeout: 30000 });
  }
}

/**
 * The publish button the user can actually press: on a phone the desktop one is hidden and the
 * sticky bottom bar's is shown, on a desktop the other way round (CreateListingView).
 */
export function publishButton(page: Page) {
  // not exact: while publishing the button also holds the spinner, whose aria-label («Loading»)
  // becomes part of the button's name («Loading Elan yayımla»)
  return page.getByRole('button', { name: /Elan yayımla$/ }).filter({ visible: true }).first();
}

/** Every POST /api/cars the page sends — a blocked publish must send none. */
export function watchCreateCalls(page: Page): { count: () => number } {
  let calls = 0;
  page.on('request', (req) => {
    if (req.method() === 'POST' && new URL(req.url()).pathname === '/api/cars') calls += 1;
  });
  return { count: () => calls };
}

/** Mileage no other listing of this seller is near (the duplicate guard: ±max(500 km, 5%)). */
export function uniqueMileage(): string {
  return String(20_000 + Math.floor(Math.random() * 180) * 1_500);
}

/**
 * Drives the full public create-listing form (make→model→year→body→generation→fuel→
 * drivetrain→transmission→[modification]→color→market→price/mileage→city→3 photos→contact)
 * and publishes it. Assumes the caller already navigated to /elanlar/yarat and is
 * authenticated. Ends with the success modal dismissed — the listing is PENDING_REVIEW.
 */
export async function fillAndPublishListing(page: Page): Promise<void> {
  await fillVehicleDetailsUpToMedia(page);

  const fileInput = page.locator('input[type="file"][accept="image/jpeg,image/png,image/webp"]');
  await fileInput.setInputFiles(CREATE_LISTING_PHOTOS);
  await expect(page.locator('#listing-section-photos img')).toHaveCount(3, { timeout: 30000 });
  await expect(page.getByText('Yüklənir…')).toHaveCount(0, { timeout: 30000 });

  await expect(page.getByLabel('Sifarişlə')).toHaveCount(0);

  await page.getByLabel('Adınız *').fill('Test Buyer');
  await page.getByLabel('Mobil nömrə *').fill('0501234567');

  await page.getByRole('button', { name: 'Elan yayımla' }).first().click();

  await expect(page.getByRole('heading', { name: 'Elan yaradıldı' })).toBeVisible({ timeout: 15000 });
  await page.getByRole('button', { name: 'Anladım' }).click();
}

export async function fillAndPublishDealerListing(
  page: Page,
  opts: { availableByOrder?: boolean; price?: string; mileage?: string } = {},
): Promise<void> {
  await page.goto('/dashboard/create');
  await fillVehicleDetailsUpToMedia(page, { price: opts.price, mileage: opts.mileage });

  const photos = opts.availableByOrder ? duplicateListingPhotos(7) : CREATE_LISTING_PHOTOS;
  const fileInput = page.locator('input[type="file"][accept="image/jpeg,image/png,image/webp"]');
  await fileInput.setInputFiles(photos);
  await expect(page.locator('#listing-section-photos img')).toHaveCount(photos.length, { timeout: 60000 });
  await expect(page.getByText('Yüklənir…')).toHaveCount(0, { timeout: 60000 });

  const orderToggle = page.getByLabel('Sifarişlə');
  await expect(orderToggle).toBeVisible({ timeout: 10000 });
  if (opts.availableByOrder) {
    await orderToggle.check();
    // No customs choice any more (2026-11-04) — the system computes it.
    await expect(page.locator('#listing-section-order-costs')).toBeVisible();
  }

  await expect(page.getByText('İrəliləyiş: 5/5')).toBeVisible({ timeout: 60000 });
  await page.getByRole('button', { name: 'Elan yayımla' }).first().click();
  await expect(page.getByRole('heading', { name: 'Elan yaradıldı' })).toBeVisible({ timeout: 20000 });
  await page.getByRole('button', { name: 'Anladım' }).click();
}

/**
 * Most-recently-created listing for the currently authenticated user. /api/dashboard/listings
 * is DEALER-only (@PreAuthorize hasRole('DEALER') on the whole controller) — buyers use the
 * separate /api/account/listings endpoint (BuyerAccountView, not MyListingsView).
 */
export async function getMyLatestListing(
  page: Page,
  source: 'account' | 'dashboard' = 'account',
): Promise<{
  id: number;
  slug: string;
  status: string;
  isOfficial?: boolean;
  hasShowroom?: boolean;
  availableByOrder?: boolean;
}> {
  const url = source === 'dashboard'
    ? '/api/dashboard/listings?size=1&page=0&sort=createdAt,desc'
    : '/api/account/listings?size=1&page=0&sort=createdAt,desc';
  const res = await page.request.get(url);
  if (!res.ok()) {
    throw new Error(`Fetching my listings failed (${res.status()}): ${await res.text()}`);
  }
  const body = await res.json();
  const first = body.content?.[0];
  if (!first) {
    throw new Error('No listings found for the current user.');
  }
  return first;
}

export async function getMyLatestListingId(page: Page): Promise<number> {
  return (await getMyLatestListing(page, 'account')).id;
}
