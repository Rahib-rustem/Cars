import { expect, request, test, type APIRequestContext, type Browser, type Page } from '@playwright/test';
import type { RealCar } from '../../../fixtures/real-listings/listings';
import { getMyLatestListing, publishButton } from '../../helpers/createListingFlow';
import { csrf as apiCsrf } from '../../helpers/listingApi';
import { adminContext, phoneOf } from '../../helpers/dealerFlow';
import { photoInput } from '../../../support/media';

/**
 * Real-browser steps for the REAL-* create-listing cases (docs/flows/create-listing/CASES.md):
 * every cascade value is picked by its label (never "the first option"), real photos, real
 * descriptions, the guest's OTP through the real dialog, moderation through the real admin panel.
 */

export const PUBLIC_URL = process.env.E2E_PUBLIC_URL ?? 'http://localhost:3000';

const CLEAR_SELECTION_LABEL = 'Seçimi ləğv et';

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Picks `label` in a cascade step. When the step already shows a chosen value (the form
 * auto-selects a step with a single option after 480 ms), the chip must carry this exact label —
 * a different auto-selection fails the test. Exact match for short labels ("Ön", "6", years),
 * "contains" for labels the button decorates (generations with years, modifications).
 */
export async function pickOption(page: Page, sectionId: string, label: string, opts: { exact?: boolean } = {}) {
  const section = page.locator(`#listing-section-${sectionId}`).first();
  await section.waitFor({ state: 'visible', timeout: 30_000 });
  const chip = section.getByRole('button', { name: CLEAR_SELECTION_LABEL });
  const name = opts.exact === false ? new RegExp(escapeRegex(label)) : label;
  const option = section.getByRole('button', { name, exact: opts.exact !== false });
  await expect(chip.or(option).first()).toBeVisible({ timeout: 30_000 });

  if (await chip.count()) {
    await expect(section, `${sectionId}: auto-selected value must be "${label}"`).toContainText(label);
    return;
  }
  if ((await option.count()) === 1) {
    // a single option auto-selects after 480 ms — clicking inside that window would toggle it off
    try {
      await expect(chip).toBeVisible({ timeout: 3_000 });
    } catch {
      /* this step has no auto-select — pick it ourselves below */
    }
  }
  // Each round first looks at the step: already chosen (by us or by the auto-select) → done;
  // otherwise a short click attempt. A click that landed while the form was still scrolling the
  // step into place is simply tried again.
  await expect(async () => {
    if (await chip.count()) return;
    await option.first().click({ timeout: 5_000 });
    await expect(chip).toBeVisible({ timeout: 3_000 });
  }, `${sectionId}: "${label}" chosen`).toPass({ timeout: 60_000 });
  await expect(section, `${sectionId}: chosen value must be "${label}"`).toContainText(label);
}

/**
 * Market and equipment are toggle chips, not a step with a "selected" chip; the choice shows only
 * in the chip's style (ChipPicker / ExtrasPicker — no aria-pressed, see CASES REAL finding).
 */
export async function pickChip(page: Page, sectionId: string, label: string) {
  const chip = page.locator(`#listing-section-${sectionId}`).first().getByRole('button', { name: label, exact: true });
  await chip.click({ timeout: 30_000 });
  await expect(chip, `${sectionId}: "${label}" selected`).toHaveClass(/border-primary-500/);
}

const LOAD_FAILED = 'Siyahı yüklənmədi. İnternet bağlantısını yoxlayıb yenidən cəhd edin.';

/**
 * Make search → make, model search → model; both by exact name. If the make list fails to load the
 * form says so and offers "Yenidən cəhd et" — the test presses it like a person would, and records
 * the event on the test (it happened when the stand's Next dev proxy aborted a request, 2026-11-25),
 * so a pass never hides how often it happens.
 */
export async function pickMakeAndModel(page: Page, car: RealCar) {
  await page.getByPlaceholder('Marka axtar...').fill(car.make);
  const make = page.getByRole('button', { name: car.make, exact: true });
  const failed = page.getByText(LOAD_FAILED);
  await expect(make.or(failed).first()).toBeVisible({ timeout: 30_000 });
  if (await failed.isVisible()) {
    test.info().annotations.push({ type: 'make-list-load-failed', description: `make search "${car.make}" failed once; retried` });
    console.warn(`[real] make list failed to load for "${car.make}" — pressing "Yenidən cəhd et"`);
    await page.getByRole('button', { name: 'Yenidən cəhd et' }).click();
  }
  await make.click({ timeout: 30_000 });
  const model = page.locator('#listing-section-model').first();
  await model.waitFor({ state: 'visible', timeout: 30_000 });
  const search = model.getByRole('searchbox');
  if (await search.count()) await search.fill(car.model.replace('-series', ''));
  await model.getByRole('button', { name: car.model, exact: true }).first().click({ timeout: 30_000 });
}

/** The whole vehicle cascade with the car's real catalog values, in the form's own order. */
export async function fillVehicle(page: Page, car: RealCar) {
  await pickMakeAndModel(page, car);
  await pickOption(page, 'year', String(car.year));
  await pickOption(page, 'body', car.body, { exact: false });
  await pickOption(page, 'generation', car.generation, { exact: false });
  await pickOption(page, 'fuelType', car.fuel);
  await pickOption(page, 'drivetrain', car.drivetrain);
  await pickOption(page, 'transmission', car.transmission);
  if (await page.locator('#listing-section-modification').count()) {
    await pickOption(page, 'modification', car.modification, { exact: false });
  }
  await pickOption(page, 'color', car.color);
  await pickChip(page, 'market', car.market);
  for (const extra of car.extras) await pickChip(page, 'extras', extra);
}

/** Seconds each real photo took from the pick until its stored copy showed in the form (last run). */
export const photoTimings: number[] = [];

/**
 * Uploads the car's photos through the photo picker (adding to any already in the form) and returns
 * the stored URL of every tile, in tile order (new files keep pick order). Records how long each photo took — real 8 MP originals
 * are checked in the browser (decode, quality, screenshot, hash) before they upload.
 */
export async function uploadRealPhotos(page: Page, files: string[]): Promise<string[]> {
  photoTimings.length = 0;
  const stored = page.locator('#listing-section-photos img[src^="http"]');
  const already = await stored.count();
  const started = Date.now();
  await photoInput(page).setInputFiles(files);
  for (let n = 1; n <= files.length; n += 1) {
    await expect(stored).toHaveCount(already + n, { timeout: 120_000 });
    photoTimings.push(Math.round((Date.now() - started) / 100) / 10);
  }
  await expect(page.getByText('Yüklənir…')).toHaveCount(0, { timeout: 60_000 });
  console.log(`[real photos] ${files.length} photos, cumulative seconds: ${photoTimings.join(', ')}`);
  return stored.evaluateAll((imgs) => imgs.map((img) => (img as HTMLImageElement).getAttribute('src') ?? ''));
}

export async function fillPriceMileageCity(page: Page, car: RealCar) {
  const numeric = page.locator('input[inputmode="numeric"]');
  await numeric.nth(0).fill(String(car.price));
  await numeric.nth(1).fill(String(car.mileage));
  await page.locator('#listing-section-location').getByRole('button', { name: 'Şəhər seçin' }).click();
  await page.getByRole('button', { name: car.city, exact: true }).first().click({ timeout: 30_000 });
}

export async function fillDescription(page: Page, text: string) {
  const editor = page.locator('.ProseMirror').first();
  await editor.click();
  await editor.fill(text);
  await expect(editor).toContainText(text.slice(0, 40));
}

export async function fillContact(page: Page, name: string, localPhone?: string) {
  const section = page.locator('#listing-section-contact');
  await section.getByLabel('Adınız').fill(name);
  if (localPhone) await section.getByLabel('Mobil nömrə').fill(localPhone);
}

/** Clicks the visible "Elan yayımla" and returns once the result modal says the listing exists. */
export async function publishAndConfirm(page: Page, heading = 'Elan yaradıldı') {
  await publishButton(page).click();
  await expect(page.getByRole('heading', { name: heading })).toBeVisible({ timeout: 60_000 });
  await page.getByRole('button', { name: 'Anladım' }).click();
}

/** The guest's sign-in dialog at publish: phone → code (shown in local mode) → confirm. */
export async function passPublishOtp(page: Page, localPhone: string) {
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible({ timeout: 15_000 });
  await dialog.getByLabel('Mobil nömrə').fill(localPhone);
  await dialog.getByRole('button', { name: 'Kod al' }).click();
  await expect(dialog.getByText(/Yerli rejim: kod — \d{6}/)).toBeVisible({ timeout: 15_000 });
  await dialog.getByRole('button', { name: 'Təsdiq et' }).click();
}

/** The signed-in user's newest listing, full detail (owner view — no view is counted). */
export async function myNewestListing(page: Page): Promise<Record<string, any>> {
  const { id } = await getMyLatestListing(page, 'account');
  const res = await page.request.get(`/api/cars/${id}`);
  if (!res.ok()) throw new Error(`reading my listing ${id} failed (${res.status()}): ${await res.text()}`);
  return res.json();
}

/** A unique local test phone (050…) for one person in this run. */
export function localPhone(n: number): string {
  return `0${phoneOf(n).slice(4)}`;
}

/** Anonymous visitor's view of a path (own cookie jar). */
export async function anonymous(): Promise<APIRequestContext> {
  return request.newContext({ baseURL: PUBLIC_URL });
}

/** The listing's status as an admin sees it (no view counted). */
export async function statusOf(admin: Page, id: number): Promise<string> {
  return (await (await admin.request.get(`/api/admin/cars/${id}`)).json()).status;
}

/** The moderation card of exactly this listing id (`#1` must not match `#10`). */
function moderationCard(admin: Page, id: number) {
  const exactId = new RegExp(`#${id}(?!\\d)`);
  return admin.locator('div').filter({ hasText: exactId }).filter({ has: admin.getByTitle('Təsdiqlə') }).last();
}

export async function openModerationCard(admin: Page, id: number) {
  await admin.goto('/moderation');
  const card = moderationCard(admin, id);
  await expect(card).toBeVisible({ timeout: 60_000 });
  return card;
}

/** Admin approves through the queue card and its confirm dialog. */
export async function adminApproveInUi(admin: Page, id: number) {
  const card = await openModerationCard(admin, id);
  await card.getByTitle('Təsdiqlə').click();
  const dialog = admin.getByRole('dialog');
  await expect(dialog).toContainText('Bu elanı təsdiqləmək istədiyinizə əminsiniz?');
  const started = Date.now();
  await dialog.getByRole('button', { name: 'Təsdiqlə' }).click();
  await expect(admin.getByText('Elan təsdiqləndi')).toBeVisible({ timeout: 120_000 });
  const seconds = (Date.now() - started) / 1000;
  console.log(`[real] admin approve of #${id} took ${seconds.toFixed(1)} s (click → "Elan təsdiqləndi")`);
  // R2: the approve no longer waits for the public site's revalidation (17–36 s before 2026-11-26)
  expect(seconds, 'admin approve answers without waiting for the site revalidation').toBeLessThan(10);
  test.info().annotations.push({ type: 'approve-seconds', description: `#${id}: ${seconds.toFixed(1)}` });
  await expect.poll(() => statusOf(admin, id), { timeout: 30_000 }).toBe('ACTIVE');
}

/** Admin rejects through the queue card: a preset by its label, or "Şəxsi mesaj" with text. */
export async function adminRejectInUi(admin: Page, id: number, reason: { presetLabel: string } | { custom: string }) {
  const card = await openModerationCard(admin, id);
  await card.getByTitle('Rədd et').click();
  const dialog = admin.getByRole('dialog');
  await expect(dialog).toContainText('İmtina səbəbi');
  if ('presetLabel' in reason) {
    await dialog.getByLabel('Mesaj növü').selectOption({ label: reason.presetLabel });
  } else {
    await dialog.getByLabel('Mesaj növü').selectOption({ label: 'Şəxsi mesaj' });
    await dialog.getByLabel('Şəxsi mesaj').fill(reason.custom);
  }
  const started = Date.now();
  await rejectDialogSubmit(admin).click();
  await expect.poll(() => statusOf(admin, id), { timeout: 120_000 }).toBe('REJECTED');
  const seconds = (Date.now() - started) / 1000;
  console.log(`[real] admin reject of #${id} took ${seconds.toFixed(1)} s (click → REJECTED)`);
  // R2: revalidation now runs after commit, off the request (was synchronous, no timeout)
  expect(seconds, 'admin reject answers without waiting for the site revalidation').toBeLessThan(10);
  test.info().annotations.push({ type: 'reject-seconds', description: `#${id}: ${seconds.toFixed(1)}` });
}

/**
 * The reject dialog's submit button — «Rədd et» (`action.reject`). Until 2026-11-26 it read
 * «İmtina» like the cancel button (REAL-REJ-012) and had to be told apart by position.
 */
export function rejectDialogSubmit(admin: Page) {
  return admin.getByRole('dialog').getByRole('button', { name: 'Rədd et', exact: true });
}

/** The reject dialog's cancel button — «İmtina» (`action.cancel`). */
export function rejectDialogCancel(admin: Page) {
  return admin.getByRole('dialog').getByRole('button', { name: 'İmtina', exact: true });
}

/** The bell's dropdown (site and admin both render it as `role="dialog"` named "Bildirişlər"). */
export function bellPanel(page: Page) {
  return page.getByRole('dialog', { name: 'Bildirişlər' });
}

/** Opens the bell (if closed) and returns its dropdown. */
export async function openBell(page: Page) {
  const panel = bellPanel(page);
  if (!(await panel.isVisible())) await page.getByRole('button', { name: 'Bildirişlər' }).first().click();
  await expect(panel).toBeVisible({ timeout: 10_000 });
  return panel;
}

/**
 * Asserts a notification with this title (and message part) shows in the bell — without reloading
 * the page, so a pass also proves it arrived live. Re-opens the bell while waiting.
 */
export async function expectNotification(page: Page, title: string, messagePart?: string) {
  await expect(async () => {
    const panel = await openBell(page);
    await expect(panel).toContainText(title, { timeout: 3_000 });
    if (messagePart) await expect(panel).toContainText(messagePart, { timeout: 3_000 });
  }).toPass({ timeout: 45_000 });
}

/** A signed-in admin page in its own context. */
export async function adminPage(browser: Browser): Promise<Page> {
  return (await adminContext(browser)).page;
}

/**
 * A write over HTTP in the page's own session, with a fresh CSRF token. The open page fetches
 * /api/auth/csrf on its own and replaces the cookie, so a token read a moment earlier can be stale;
 * the server then answers 403 `auth.csrf_invalid` (logged as "CSRF refused … token mismatch").
 * Up to three tries with a new token each (the site's api-client retries once).
 */
async function writeWithCsrf(
  page: Page,
  send: (headers: Record<string, string>) => Promise<import('@playwright/test').APIResponse>,
): Promise<import('@playwright/test').APIResponse> {
  // Since the stand's live notifications work (2026-11-28) the open page's own requests can rotate
  // XSRF-TOKEN in the shared cookie jar right between our GET /auth/csrf and the write — twice
  // within 30 ms was seen. So: let the page settle, then up to three tries, each with a fresh token.
  await page.waitForLoadState('networkidle').catch(() => undefined);
  let res = await send(await apiCsrf(page.request));
  for (let attempt = 2; attempt <= 3 && res.status() === 403; attempt++) {
    test.info().annotations.push({ type: 'csrf-retry', description: `${res.url()} answered 403; try ${attempt} with a new token` });
    await page.waitForTimeout(500);
    res = await send(await apiCsrf(page.request));
  }
  return res;
}

/** Owner creates a listing over HTTP with the car's real photos (for moderation cases). */
export async function createOverApi(page: Page, car: RealCar, overrides: Record<string, unknown> = {}): Promise<number> {
  const urls: string[] = [];
  const fs = await import('node:fs');
  for (const file of car.photos.slice(0, 3)) {
    const res = await writeWithCsrf(page, (headers) => page.request.post('/api/media/photos', {
      headers: { ...headers, 'Content-Type': 'image/jpeg' },
      data: fs.readFileSync(file),
      timeout: 120_000,
    }));
    if (!res.ok()) throw new Error(`photo upload failed (${res.status()}): ${await res.text()}`);
    urls.push((await res.json()).publicUrl);
  }
  const fuelEnum: Record<string, string> = { Benzin: 'GASOLINE', Dizel: 'DIESEL', Hibrid: 'HYBRID', Elektro: 'ELECTRIC' };
  const transmissionEnum = car.transmission.startsWith('Mexaniki') ? 'MANUAL' : 'AUTOMATIC';
  const res = await writeWithCsrf(page, (headers) => page.request.post('/api/cars', {
    headers,
    data: {
      make: car.make, model: car.model, year: car.year, price: car.price, priceCurrency: 'AZN',
      mileage: car.mileage + Math.floor(Math.random() * 20) * 1_000, mileageUnit: 'km', color: car.color,
      fuelType: fuelEnum[car.fuel], transmission: transmissionEnum, condition: 'USED',
      location: car.city, description: car.description, contactName: 'Rauf Məmmədov',
      contactPhone: `+994${(overrides.localPhone as string | undefined)?.slice(1) ?? '501112233'}`,
      imageUrls: urls, isOfficial: false, hasShowroom: false, vinVerified: false, availableByOrder: false,
      creditAvailable: false, barterPossible: false,
      ...Object.fromEntries(Object.entries(overrides).filter(([k]) => k !== 'localPhone')),
    },
  }));
  // POST /api/cars answers 200 with the listing (the admin endpoint answers 201)
  if (!res.ok()) throw new Error(`create failed (${res.status()}): ${await res.text()}`);
  return (await res.json()).id;
}
