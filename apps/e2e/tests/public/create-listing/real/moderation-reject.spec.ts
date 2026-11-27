import { expect, test, type Browser, type Page } from '@playwright/test';
import {
  CAMRY,
  CUSTOM_REJECT_REASON,
  IONIQ,
  MAZDA6,
  NOTIFICATIONS,
  REJECT_PRESETS,
  SPORTAGE,
  type RealCar,
} from '../../../fixtures/real-listings/listings';
import { authenticateAs } from '../../helpers/realBusinessFlow';
import {
  adminApproveInUi,
  adminPage,
  adminRejectInUi,
  anonymous,
  createOverApi,
  expectNotification,
  localPhone,
  openModerationCard,
  rejectDialogCancel,
  rejectDialogSubmit,
  statusOf,
} from './realFlow';

/**
 * REAL-REJ-* — an admin turns a listing down (docs/flows/create-listing/CASES.md § REAL): every preset
 * reason and a typed one reach the seller word for word, in the bell and in the cabinet; the listing
 * is hidden from everyone else; the seller fixes and resubmits it, or deletes it; an approved listing
 * edited later is reviewed again and can be turned down.
 *
 * Listings are created over HTTP with the car's real photos (the create form itself is REAL-CRT /
 * REAL-WRG); everything the admin and the seller do here is in the real browser. One seller per case:
 * a private seller may have only 5 listings waiting for review and 5 created per hour.
 */

test.describe.configure({ mode: 'serial' });
test.setTimeout(300_000);

let admin: Page;
const ids: Record<string, number> = {};

test.beforeAll(async ({ browser }: { browser: Browser }) => {
  admin = await adminPage(browser);
});
test.afterAll(async () => {
  await admin?.context().close();
});

async function newSeller(browser: Browser, n: number): Promise<Page> {
  const page = await (await browser.newContext()).newPage();
  await authenticateAs(page, `+994${localPhone(n).slice(1)}`);
  return page;
}

async function sellerListing(page: Page, car: RealCar, n: number): Promise<number> {
  return createOverApi(page, car, { localPhone: localPhone(n) });
}

/** The seller's cabinet row of this listing. */
async function cabinetRow(page: Page, id: number) {
  await page.goto('/account');
  const row = page.getByRole('listitem').filter({ has: page.locator(`a[href^="/elanlar/${id}-"]`) });
  await expect(row).toBeVisible({ timeout: 30_000 });
  return row;
}

async function expectSellerSeesRejection(page: Page, id: number, message: string) {
  await expectNotification(page, NOTIFICATIONS.rejected, message);
  const row = await cabinetRow(page, id);
  await expect(row).toContainText('İmtina edilib');
  await expect(row).toContainText(message);
}

async function expectHiddenFromEveryone(id: number) {
  const anon = await anonymous();
  expect((await anon.get(`/api/cars/${id}`)).status(), `#${id} direct`).toBe(404);
  const search = await (await anon.get('/api/cars?size=200')).json();
  expect((search.content as Array<{ id: number }>).map((c) => c.id), `#${id} in search`).not.toContain(id);
  await anon.dispose();
}

REJECT_PRESETS.forEach((preset, i) => {
  test(`REAL-REJ-00${i + 1} — preset "${preset.label}": the seller gets "${preset.message}" in the bell and in the cabinet`, async ({ browser }) => {
    const n = 501 + i;
    const seller = await newSeller(browser, n);
    const id = await sellerListing(seller, [CAMRY, SPORTAGE, IONIQ, MAZDA6, CAMRY][i], n);
    ids[preset.id] = id;
    await seller.goto('/account');

    await adminRejectInUi(admin, id, { presetLabel: preset.label });
    await expectSellerSeesRejection(seller, id, preset.message);
    await expectHiddenFromEveryone(id);
    await seller.context().close();
  });
});

test('REAL-REJ-006 — "Şəxsi mesaj": the admin\'s own words reach the seller exactly', async ({ browser }) => {
  const seller = await newSeller(browser, 506);
  const id = await sellerListing(seller, SPORTAGE, 506);
  ids.CUSTOM = id;
  await seller.goto('/account');

  await adminRejectInUi(admin, id, { custom: CUSTOM_REJECT_REASON });
  await expectSellerSeesRejection(seller, id, CUSTOM_REJECT_REASON);
  await seller.context().close();
});

test('REAL-REJ-007 — "Şəxsi mesaj" left empty: the reject button stays disabled and the listing stays under review', async ({ browser }) => {
  const seller = await newSeller(browser, 507);
  const id = await sellerListing(seller, IONIQ, 507);

  const card = await openModerationCard(admin, id);
  await card.getByTitle('Rədd et').click();
  const dialog = admin.getByRole('dialog');
  await dialog.getByLabel('Mesaj növü').selectOption({ label: 'Şəxsi mesaj' });
  await expect(dialog.getByLabel('Şəxsi mesaj')).toHaveValue('');
  await expect(rejectDialogSubmit(admin)).toBeDisabled();
  await dialog.getByLabel('Şəxsi mesaj').fill('   ');
  await expect(rejectDialogSubmit(admin), 'spaces only').toBeDisabled();
  await rejectDialogCancel(admin).click();
  expect(await statusOf(admin, id)).toBe('PENDING_REVIEW');
  await seller.context().close();
});

test('REAL-REJ-008 — a rejected listing is hidden: direct link, listing page, search, make page; only its owner sees it', async ({ browser }) => {
  const id = ids.CUSTOM;
  const anon = await anonymous();
  const detail = await anon.get(`/api/cars/${id}`);
  expect(detail.status()).toBe(404);
  const ownerView = await admin.request.get(`/api/admin/cars/${id}`);
  const slug = (await ownerView.json()).slug as string;
  expect((await anon.get(`/elanlar/${slug}`)).status(), 'listing page').toBe(404);
  expect(await (await anon.get('/elanlar/marka/kia')).text(), 'make page').not.toContain(slug);
  await anon.dispose();

  // a different signed-in person cannot open it either
  const stranger = await newSeller(browser, 508);
  expect((await stranger.request.get(`/api/cars/${id}`)).status(), 'another user').toBe(404);
  await stranger.context().close();
});

test('REAL-REJ-009 — the seller fixes the rejected listing and resubmits; it is reviewed again, approved and goes public', async ({ browser }) => {
  // the "Tam qiymət tələbi" listing: the seller corrects the price
  const seller = await newSeller(browser, 503);
  const id = ids.PRICE_FULL;
  const row = await cabinetRow(seller, id);
  await row.getByRole('button', { name: 'Əməliyyatlar' }).click();
  await seller.getByRole('menuitem', { name: 'Düzəlt' }).click();
  // the stand's next dev compiles the edit page on first open (15–19 s observed)
  await expect(seller).toHaveURL(new RegExp(`/account/listings/${id}/edit`), { timeout: 60_000 });

  const price = seller.locator('input[inputmode="numeric"]').first();
  await expect(price).toBeVisible({ timeout: 60_000 });
  await price.fill('23 900');
  await seller.getByRole('button', { name: 'Yadda saxla' }).click();
  await expect(seller.getByRole('heading', { name: 'Elan yeniləndi' })).toBeVisible({ timeout: 60_000 });
  await seller.getByRole('button', { name: 'Anladım' }).click();

  await expect.poll(() => statusOf(admin, id), { timeout: 30_000 }).toBe('PENDING_REVIEW');
  await expectNotification(seller, NOTIFICATIONS.submitted);

  await adminApproveInUi(admin, id);
  await expectNotification(seller, NOTIFICATIONS.approved);
  const anon = await anonymous();
  const pub = await anon.get(`/api/cars/${id}`);
  expect(pub.status()).toBe(200);
  expect(Number((await pub.json()).price)).toBe(23_900);
  await anon.dispose();
  await seller.context().close();
});

test('REAL-REJ-010 — the seller deletes a rejected listing: gone from the cabinet, its photos are removed from storage', async ({ browser }) => {
  const seller = await newSeller(browser, 501);
  const id = ids.NONCOMPLIANT_CONTENT;
  const photoUrls = ((await (await seller.request.get(`/api/cars/${id}`)).json()).media as Array<{ url: string }>).map((m) => m.url);
  expect(photoUrls.length).toBeGreaterThan(0);

  const row = await cabinetRow(seller, id);
  await row.getByRole('button', { name: 'Əməliyyatlar' }).click();
  await seller.getByRole('menuitem', { name: 'Sil' }).click();
  await seller.getByRole('button', { name: 'Sil' }).last().click();
  await expect(seller.getByText('Elan silindi')).toBeVisible();
  await expect(row).toHaveCount(0, { timeout: 30_000 });
  expect((await seller.request.get(`/api/cars/${id}`)).status()).toBe(404);

  const anon = await anonymous();
  for (const url of photoUrls) {
    await expect.poll(async () => (await anon.get(url)).status(), { timeout: 30_000, message: url }).toBe(404);
  }
  await anon.dispose();
  await seller.context().close();
});

test('REAL-REJ-011 — an approved listing edited later goes back to review and off the site; the admin turns it down', async ({ browser }) => {
  const seller = await newSeller(browser, 509);
  const id = await sellerListing(seller, MAZDA6, 509);
  await adminApproveInUi(admin, id);
  const anon = await anonymous();
  expect((await anon.get(`/api/cars/${id}`)).status(), 'public after approval').toBe(200);

  const row = await cabinetRow(seller, id);
  await row.getByRole('button', { name: 'Əməliyyatlar' }).click();
  await seller.getByRole('menuitem', { name: 'Düzəlt' }).click();
  const price = seller.locator('input[inputmode="numeric"]').first();
  await expect(price).toBeVisible({ timeout: 60_000 });
  await price.fill('26 500');
  await seller.getByRole('button', { name: 'Yadda saxla' }).click();
  await expect(seller.getByRole('heading', { name: 'Elan yeniləndi' })).toBeVisible({ timeout: 60_000 });
  await seller.getByRole('button', { name: 'Anladım' }).click();

  await expect.poll(() => statusOf(admin, id), { timeout: 30_000 }).toBe('PENDING_REVIEW');
  expect((await anon.get(`/api/cars/${id}`)).status(), 'off the site while under review').toBe(404);

  const preset = REJECT_PRESETS[0];
  await adminRejectInUi(admin, id, { presetLabel: preset.label });
  await expectSellerSeesRejection(seller, id, preset.message);
  expect((await anon.get(`/api/cars/${id}`)).status(), 'off the site after rejection').toBe(404);
  await anon.dispose();
  await seller.context().close();
});

test('REAL-REJ-012 — the reject dialog\'s two buttons say different things: «İmtina» closes, «Rədd et» rejects', async ({ browser }) => {
  // fixed 2026-11-26 (R1): both read «İmtina» before — action.reject is now «Rədd et»
  const seller = await newSeller(browser, 510);
  const id = await sellerListing(seller, CAMRY, 510);
  const card = await openModerationCard(admin, id);
  await card.getByTitle('Rədd et').click();
  const labels = await admin.getByRole('dialog').getByRole('button').allInnerTexts();
  const cancel = await rejectDialogCancel(admin).innerText();
  const submit = await rejectDialogSubmit(admin).innerText();
  await rejectDialogCancel(admin).click();
  await seller.context().close();
  expect(cancel, `dialog buttons: ${labels.join(' | ')}`).not.toBe(submit);
  expect([cancel.trim(), submit.trim()]).toEqual(['İmtina', 'Rədd et']);
});
