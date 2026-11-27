import { expect, test, type Browser, type Page } from '@playwright/test';
import { CAMRY, NOTIFICATIONS } from '../../../fixtures/real-listings/listings';
import { authenticateAs } from '../../helpers/realBusinessFlow';
import { getMyLatestListing } from '../../helpers/createListingFlow';
import {
  adminApproveInUi,
  adminPage,
  anonymous,
  bellPanel,
  expectNotification,
  fillContact,
  fillDescription,
  fillPriceMileageCity,
  fillVehicle,
  localPhone,
  openModerationCard,
  publishAndConfirm,
  uploadRealPhotos,
} from './realFlow';

/**
 * REAL-MOD-* — one real listing, start to finish: the seller is told it is under review, nobody
 * else sees it, the admin is told and reviews the real photos, approves, the seller learns it live,
 * and the listing is public everywhere a buyer looks (docs/flows/create-listing/CASES.md § REAL).
 */

test.describe.configure({ mode: 'serial' });
test.setTimeout(300_000);

let seller: Page;
let admin: Page;
let listing: { id: number; slug: string };
const SELLER = 'Rauf Məmmədov';

test.beforeAll(async ({ browser }: { browser: Browser }) => {
  seller = await (await browser.newContext()).newPage();
  admin = await adminPage(browser);
});

test.afterAll(async () => {
  await seller?.context().close();
  await admin?.context().close();
});

test('REAL-MOD-001 — after publishing: "moderasiya üçün göndərildi" in the bell, "Yoxlanılır" in the cabinet, invisible to everyone else', async () => {
  await authenticateAs(seller, `+994${localPhone(401).slice(1)}`);
  await seller.goto('/elanlar/yarat');
  await fillVehicle(seller, CAMRY);
  await uploadRealPhotos(seller, CAMRY.photos.slice(0, 4));
  await fillPriceMileageCity(seller, CAMRY);
  await fillDescription(seller, CAMRY.description);
  await fillContact(seller, SELLER);
  await publishAndConfirm(seller);
  const mine = await getMyLatestListing(seller);
  listing = { id: mine.id, slug: mine.slug };
  expect(mine.status).toBe('PENDING_REVIEW');

  await expectNotification(seller, NOTIFICATIONS.submitted, '2019 Toyota Camry');

  await seller.goto('/account');
  const row = seller.getByRole('listitem').filter({ has: seller.locator(`a[href^="/elanlar/${listing.id}-"]`) });
  await expect(row).toContainText('Yoxlanılır', { timeout: 30_000 });

  const anon = await anonymous();
  expect((await anon.get(`/api/cars/${listing.id}`)).status(), 'direct API').toBe(404);
  expect((await anon.get(`/elanlar/${listing.slug}`)).status(), 'listing page').toBe(404);
  const search = await (await anon.get('/api/cars?make=Toyota&model=Camry&size=100')).json();
  expect((search.content as Array<{ id: number }>).map((c) => c.id), 'search results').not.toContain(listing.id);
  expect(await (await anon.get('/elanlar/marka/toyota')).text(), 'make page').not.toContain(listing.slug);
  await anon.dispose();
});

test('REAL-MOD-002 — the admin is told ("Yeni elan moderasiyada") and the queue card shows the real photos, the price and the seller', async () => {
  await admin.goto('/moderation');
  await expectNotification(admin, NOTIFICATIONS.adminNewListing, '2019 Toyota Camry');
  await expect(bellPanel(admin)).toContainText(SELLER);
  await admin.keyboard.press('Escape');

  const card = await openModerationCard(admin, listing.id);
  await expect(card).toContainText(/38\s?500/);
  await expect(card).toContainText('Toyota');
  const photo = card.locator('img[src^="http"]').first();
  await expect(photo).toBeVisible();
  expect(await photo.evaluate((img) => (img as HTMLImageElement).naturalWidth), 'the photo actually loads').toBeGreaterThan(0);
});

test('REAL-MOD-003 — the admin approves; the seller, page left open, gets "Elanınız təsdiqləndi" without reloading and it leads to the listing', async () => {
  await seller.goto('/account');
  await expect(seller.getByRole('button', { name: 'Bildirişlər' }).first()).toBeVisible();

  await adminApproveInUi(admin, listing.id);

  // no reload — the notification has to arrive over the live connection
  await expectNotification(seller, NOTIFICATIONS.approved, 'Toyota Camry');
  await bellPanel(seller).getByText(NOTIFICATIONS.approved).first().click();
  await expect(seller).toHaveURL(new RegExp(`/elanlar/${listing.id}-`), { timeout: 30_000 });
});

test('REAL-MOD-004 — approved: anyone sees the listing page with its photos and description, in search and on the make page', async ({ browser }) => {
  const visitor = await (await browser.newContext()).newPage();
  const res = await visitor.goto(`/elanlar/${listing.slug}`);
  expect(res?.status()).toBe(200);
  await expect(visitor.getByRole('heading', { level: 1 })).toContainText('Toyota Camry');
  await expect(visitor.locator('body')).toContainText('Rəsmi dilerdən alınıb');
  // the public page writes the price "38.500 ₼"; the specs come from the catalog picks
  await expect(visitor.locator('body')).toContainText('38.500 ₼');
  for (const spec of ['Sedan', 'VIII (XV70)', 'Qara', 'Rəsmi diler', 'Bakı', 'Arxa görüntü kamerası']) {
    await expect(visitor.locator('body'), spec).toContainText(spec);
  }
  const loaded = await visitor.locator('main img[src*="/media/files/"]').evaluateAll(
    (imgs) => imgs.filter((img) => (img as HTMLImageElement).naturalWidth > 0).length,
  );
  expect(loaded, 'photos rendered on the public page').toBeGreaterThanOrEqual(1);

  const anon = await anonymous();
  expect((await anon.get(`/api/cars/${listing.id}`)).status()).toBe(200);
  const search = await (await anon.get('/api/cars?make=Toyota&model=Camry&size=100')).json();
  expect((search.content as Array<{ id: number }>).map((c) => c.id), 'search results').toContain(listing.id);
  expect(await (await anon.get('/elanlar/marka/toyota')).text(), 'make page').toContain(`${listing.id}-`);
  await anon.dispose();
  await visitor.context().close();
});
