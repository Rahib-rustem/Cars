import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { expect, request, test, type APIRequestContext, type Page, type Request } from '@playwright/test';
import { authenticateBuyer } from '../helpers/auth';
import { fillVehicleDetailsUpToMedia } from '../helpers/createListingFlow';
import { MEDIA_ERROR_TEXT, fixture, photoInput, photoTiles, uploadPhotos, videoInput } from '../../support/media';

/**
 * Media — guest flow in a real browser (network proof + screenshots at 1280 and 390) and the
 * security cases from docs/flows/media/CASES.md (MEDIA-SEC-*, MEDIA-WEB-020). test.fail = 🐞:
 * an expected-behaviour test that fails today; remove the marker with the fix.
 */
const SHOT_DIR = process.env.E2E_SHOT_DIR
  ?? '/private/tmp/claude-501/-Users-rahib-Desktop-generals-cars/f2dc5586-51a9-48b1-9a7b-b24034f91654/scratchpad/media-visual';
const BACKEND = process.env.E2E_BACKEND_URL ?? 'http://localhost:18080';
const PUBLIC = process.env.E2E_PUBLIC_URL ?? 'http://localhost:3000';
fs.mkdirSync(SHOT_DIR, { recursive: true });

async function shot(page: Page, name: string, width: number) {
  await page.screenshot({ path: path.join(SHOT_DIR, `${name}-${width}.png`), fullPage: false });
}

async function csrf(req: APIRequestContext): Promise<Record<string, string>> {
  const { headerName, token } = await (await req.get('/api/auth/csrf')).json();
  return { [headerName]: token };
}

/** Anonymous API context (a different visitor, no cookies). */
async function stranger(): Promise<APIRequestContext> {
  return request.newContext({ baseURL: PUBLIC });
}

async function mintDraft(req: APIRequestContext): Promise<string> {
  const res = await req.post('/api/media/draft', { headers: await csrf(req) });
  expect(res.ok(), `draft ${res.status()} ${await res.text()}`).toBeTruthy();
  return (await res.json()).draftId;
}

/** draft → presign → PUT → confirm as an anonymous guest, over HTTP only. */
async function guestUpload(req: APIRequestContext, draftId: string, file = fixture('photo-1-1600x1200.jpg')) {
  const presign = await req.post('/api/media/presign', { headers: await csrf(req),
    data: { filename: 'p.jpg', contentType: 'image/jpeg', mediaType: 'IMAGE', fileSize: file.bytes, draftId } });
  expect(presign.ok(), await presign.text()).toBeTruthy();
  const { uploadUrl, publicUrl } = await presign.json();
  const put = await req.put(uploadUrl, { headers: { 'Content-Type': 'image/jpeg', ...(await csrf(req)) }, data: fs.readFileSync(file.path) });
  expect(put.ok(), `PUT ${put.status()}`).toBeTruthy();
  const confirm = await req.post('/api/media/confirm', { headers: await csrf(req), data: { publicUrl, mediaType: 'IMAGE', draftId } });
  expect(confirm.ok(), await confirm.text()).toBeTruthy();
  return publicUrl as string;
}

async function userUpload(page: Page, file: ReturnType<typeof fixture>) {
  const presign = await page.request.post('/api/media/presign', { headers: await csrf(page.request),
    data: { filename: 'p.jpg', contentType: 'image/jpeg', mediaType: 'IMAGE', fileSize: file.bytes } });
  expect(presign.ok(), await presign.text()).toBeTruthy();
  const { uploadUrl, publicUrl } = await presign.json();
  await page.request.put(uploadUrl, { headers: { 'Content-Type': 'image/jpeg', ...(await csrf(page.request)) }, data: fs.readFileSync(file.path) });
  const confirm = await page.request.post('/api/media/confirm', { headers: await csrf(page.request), data: { publicUrl, mediaType: 'IMAGE' } });
  expect(confirm.ok(), await confirm.text()).toBeTruthy();
  return publicUrl as string;
}

function listingBody(imageUrls: string[]) {
  return {
    make: 'Hyundai', model: 'Media E2E', year: 2012 + Math.floor(Math.random() * 10),
    price: 10000 + Math.floor(Math.random() * 20000), mileage: 1000 + Math.floor(Math.random() * 200000),
    color: 'Ağ', fuelType: 'GASOLINE', transmission: 'AUTOMATIC', condition: 'USED', location: 'Bakı',
    contactName: 'Media E2E', contactPhone: '+994551234567', imageUrls,
  };
}

async function createListing(page: Page, imageUrls: string[]) {
  return page.request.post('/api/cars', { headers: await csrf(page.request), data: listingBody(imageUrls) });
}

const sha = (b: Buffer) => crypto.createHash('sha256').update(b).digest('hex');
async function served(url: string): Promise<{ status: number; hash: string }> {
  const ctx = await request.newContext();
  const res = await ctx.get(url);
  const out = { status: res.status(), hash: res.ok() ? sha(await res.body()) : '' };
  await ctx.dispose();
  return out;
}

test.describe('guest upload in a real browser — network proof and screen states', () => {
  for (const width of [1280, 390]) {
    test(`${width}px: empty, uploading, refused, too many pixels, several + primary, trim modal — all as a guest`, async ({ page }) => {
      test.setTimeout(240_000);
      await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
      const media: Request[] = [];
      page.on('request', (r) => { if (r.url().includes('/api/media/')) media.push(r); });

      // Isolates media from MEDIA-X-001 (below): the create form's price check answers 401 to a
      // guest and the client then sends the guest to /login. Only that one call is stubbed.
      await page.route('**/api/cars/price-assessment', (route) => route.fulfill({ status: 200, contentType: 'application/json',
        body: JSON.stringify({ available: false, outlier: false, lowerBound: null, upperBound: null, currency: null }) }));
      await page.goto('/elanlar/yarat');
      await fillVehicleDetailsUpToMedia(page);
      const section = page.locator('#listing-section-photos');
      await section.scrollIntoViewIfNeeded();
      await expect(page.getByText('Mütləq bucaqlar: 0/3')).toBeVisible();
      await shot(page, 'empty', width);

      // in flight: hold confirm so the tile's "Yüklənir…" state is visible
      let release!: () => void;
      const held = new Promise<void>((r) => { release = r; });
      await page.route('**/api/media/confirm', async (route) => { await held; await route.continue(); });
      await photoInput(page).setInputFiles(fixture('photo-1-1600x1200.jpg').path);
      await expect(page.getByText('Yüklənir…').first()).toBeVisible({ timeout: 30_000 });
      await shot(page, 'uploading', width);
      release();
      await page.unroute('**/api/media/confirm');
      await expect(page.getByText('Yüklənir…')).toHaveCount(0, { timeout: 30_000 });

      // client refusal with the real reason
      await photoInput(page).setInputFiles(fixture('photo-too-small-600x450.jpg').path);
      await expect(page.getByText(MEDIA_ERROR_TEXT.imageDimensions)).toBeVisible({ timeout: 15_000 });
      // the alert renders under the video block — not next to the photo slots (MEDIA-VIS-010)
      const tilesBox = await section.getByRole('button', { name: 'Şəkil əlavə et' }).boundingBox();
      const alertBox = await page.getByText(MEDIA_ERROR_TEXT.imageDimensions).boundingBox();
      console.log(`${width}: add-photo button y=${tilesBox?.y}, error alert y=${alertBox?.y}`);
      await page.getByText(MEDIA_ERROR_TEXT.imageDimensions).scrollIntoViewIfNeeded();
      await shot(page, 'error-too-small', width);

      // 45 MP (too large): refused in the browser — but only because the pre-upload resize turns it
      // into 1024×569, which is then "too small" (MEDIA-WEB-030); no request reaches the server.
      const before45 = media.length;
      await photoInput(page).setInputFiles(fixture('photo-too-many-pixels-9000x5000.jpg').path);
      await expect(page.getByText(MEDIA_ERROR_TEXT.imageDimensions)).toBeVisible({ timeout: 30_000 });
      await page.waitForTimeout(1500);
      expect(media.slice(before45).filter((r) => r.url().includes('/presign'))).toHaveLength(0);
      await page.getByText(MEDIA_ERROR_TEXT.imageDimensions).scrollIntoViewIfNeeded();
      await shot(page, 'error-too-large', width);

      await uploadPhotos(page, [fixture('photo-2-1600x1200.jpg'), fixture('photo-3-1600x1200.jpg'), fixture('photo-4-1600x1200.jpg')], 4);
      await expect(page.getByText('Mütləq bucaqlar: 3/3')).toBeVisible();
      await section.scrollIntoViewIfNeeded();
      await shot(page, 'several-photos', width);
      const before = await photoTiles(page).evaluateAll((i) => (i as HTMLImageElement[]).map((x) => x.src));
      await section.getByRole('button', { name: 'Əsas şəkil et' }).last().click();
      const after = await photoTiles(page).evaluateAll((i) => (i as HTMLImageElement[]).map((x) => x.src));
      expect(after[0]).toBe(before[before.length - 1]);
      await shot(page, 'reordered-primary', width);

      await videoInput(page).setInputFiles(fixture('video-10s-silent.mp4').path);
      const modal = page.getByRole('dialog').filter({ hasText: 'Videonu kəsin' });
      await expect(modal).toBeVisible({ timeout: 30_000 });
      await page.waitForTimeout(800);
      await shot(page, 'trim-modal', width);
      await modal.getByRole('button', { name: 'İmtina' }).click();
      await expect(modal).toBeHidden();

      // network proof: one draft, every presign/confirm carries the same draftId, no Authorization
      const drafts = media.filter((r) => r.url().endsWith('/api/media/draft'));
      expect(drafts).toHaveLength(1);
      const draftId = (await (await drafts[0].response())!.json()).draftId;
      const scoped = media.filter((r) => /\/api\/media\/(presign|confirm)$/.test(r.url()));
      expect(scoped.length).toBeGreaterThanOrEqual(8);
      for (const r of scoped) {
        expect(r.postDataJSON().draftId, r.url()).toBe(draftId);
        expect(r.headers()['authorization']).toBeUndefined();
        expect(r.headers()['x-xsrf-token'], 'CSRF header on every guest mutation').toBeTruthy();
      }
      const puts = media.filter((r) => r.method() === 'PUT');
      for (const r of puts) expect(r.url()).toContain(`/api/media/local/draft-${draftId}/photos/`);
    });
  }
});

test('MEDIA-X-001: a guest who has entered the price stays on the create form while photos upload', async ({ page }) => {
  test.fail(process.env.E2E_EXPECT_BUGS !== '0',
    'BUG MEDIA-X-001 (listing-agent/auth-agent) — POST /api/cars/price-assessment is 401 for a guest → refresh 401 → /login');
  test.setTimeout(120_000);
  const statuses: string[] = [];
  page.on('response', (r) => { if (/price-assessment|auth\/refresh/.test(r.url())) statuses.push(`${r.status()} ${new URL(r.url()).pathname}`); });
  await page.goto('/elanlar/yarat');
  await fillVehicleDetailsUpToMedia(page);
  await photoInput(page).setInputFiles(fixture('photo-1-1600x1200.jpg').path);
  await page.waitForTimeout(3000);
  await shot(page, 'guest-after-price-entered', 1280);
  console.log('price/refresh calls:', statuses.join(', '), '→', page.url());
  expect(new URL(page.url()).pathname).toBe('/elanlar/yarat');
});

test('MEDIA-WEB-030: an ordinary 16:9 phone photo (1920×1080) is accepted', async ({ page }) => {
  test.fail(process.env.E2E_EXPECT_BUGS !== '0',
    'BUG MEDIA-WEB-030 — resizeImageIfNeeded shrinks it to 1024×576 BEFORE the 640 px check → "too small"');
  test.setTimeout(120_000);
  await authenticateBuyer(page);
  await page.goto('/elanlar/yarat');
  await fillVehicleDetailsUpToMedia(page);
  await photoInput(page).setInputFiles(fixture('photo-16x9-1920x1080.jpg').path);
  await page.waitForTimeout(4000);
  await page.locator('#listing-section-photos').scrollIntoViewIfNeeded();
  await shot(page, 'wide-16x9-photo', 1280);
  await expect(page.getByText(MEDIA_ERROR_TEXT.imageDimensions)).toHaveCount(0);
  await expect(photoTiles(page)).toHaveCount(1);
});

test.describe('security (🐞 = test.fail)', () => {
  test('MEDIA-SEC-001: a stranger with the draftId from a published guest photo URL must not delete it (confirm as VIDEO)', async ({ page }) => {
    test.fail(process.env.E2E_EXPECT_BUGS !== '0', 'BUG MEDIA-SEC-001 — confirm with the leaked draftId + mediaType=VIDEO deletes the live photo');
    const guest = await stranger();
    const draftId = await mintDraft(guest);
    const urls = [];
    for (const f of ['photo-1-1600x1200.jpg', 'photo-2-1600x1200.jpg', 'photo-3-1600x1200.jpg']) urls.push(await guestUpload(guest, draftId, fixture(f)));
    await authenticateBuyer(page); // the guest signs in at publish (OTP) — same as PublishOtpModal
    const created = await createListing(page, urls);
    expect(created.ok(), await created.text()).toBeTruthy();
    expect((await served(urls[0])).status).toBe(200);

    const attacker = await stranger();
    const leaked = urls[0].match(/draft-([0-9a-f-]{36})\//)![1];
    await attacker.post('/api/media/confirm', { headers: await csrf(attacker), data: { publicUrl: urls[0], mediaType: 'VIDEO', draftId: leaked } });
    expect((await served(urls[0])).status, 'the live photo must still be served').toBe(200);
  });

  test('MEDIA-SEC-002: a stranger must not overwrite a published guest photo (presign with draftId + uploadKey)', async ({ page }) => {
    test.fail(process.env.E2E_EXPECT_BUGS !== '0', 'BUG MEDIA-SEC-002 — presign hands out the live photo key, PUT replaces it');
    const guest = await stranger();
    const draftId = await mintDraft(guest);
    const urls = [];
    for (const f of ['photo-1-1600x1200.jpg', 'photo-2-1600x1200.jpg', 'photo-3-1600x1200.jpg']) urls.push(await guestUpload(guest, draftId, fixture(f)));
    await authenticateBuyer(page);
    expect((await createListing(page, urls)).ok()).toBeTruthy();
    const before = await served(urls[0]);

    const attacker = await stranger();
    const objectId = urls[0].match(/photos\/([0-9a-f-]{36})\.jpg$/)![1];
    const other = fixture('photo-4-1600x1200.jpg');
    const presign = await attacker.post('/api/media/presign', { headers: await csrf(attacker),
      data: { filename: 'x.jpg', contentType: 'image/jpeg', mediaType: 'IMAGE', fileSize: other.bytes, draftId, uploadKey: objectId } });
    if (presign.ok()) {
      const { uploadUrl } = await presign.json();
      await attacker.put(uploadUrl, { headers: { 'Content-Type': 'image/jpeg', ...(await csrf(attacker)) }, data: fs.readFileSync(other.path) });
    }
    expect((await served(urls[0])).hash, 'the live photo bytes must be unchanged').toBe(before.hash);
  });

  test('MEDIA-SEC-004: user A must not attach user B\'s photos (and so must not be able to delete them)', async ({ browser }) => {
    test.fail(process.env.E2E_EXPECT_BUGS !== '0', 'BUG MEDIA-SEC-004 — createCar only checks the URL shape; deleting the listing deletes B\'s files');
    const bPage = await (await browser.newContext({ baseURL: PUBLIC })).newPage();
    await authenticateBuyer(bPage);
    const bPhotos = [];
    for (const f of ['photo-1-1600x1200.jpg', 'photo-2-1600x1200.jpg', 'photo-3-1600x1200.jpg']) bPhotos.push(await userUpload(bPage, fixture(f)));

    const aPage = await (await browser.newContext({ baseURL: PUBLIC })).newPage();
    await authenticateBuyer(aPage);
    const created = await createListing(aPage, bPhotos);
    if (created.ok()) {
      const id = (await created.json()).id;
      await aPage.request.delete(`/api/cars/${id}`, { headers: await csrf(aPage.request) });
    }
    expect(created.status(), 'attaching someone else\'s upload must be refused').toBeGreaterThanOrEqual(400);
    expect((await served(bPhotos[0])).status, 'B\'s photo must still exist').toBe(200);
  });

  test('MEDIA-WEB-020: a guest pasting a logo link on the business application stays on the page', async ({ page }) => {
    test.fail(process.env.E2E_EXPECT_BUGS !== '0', 'BUG MEDIA-WEB-020 — pasted link ignores deferUpload: browser fetch (CORS) fails → import-url 401 for a guest → /login, form lost');
    const calls: string[] = [];
    page.on('response', (r) => { if (r.url().includes('/api/media/')) calls.push(`${r.status()} ${new URL(r.url()).pathname}`); });
    await page.goto('/avtosalonlar/qosul');
    await page.getByRole('button', { name: /Ətraflı məlumat/ }).click();
    await page.getByRole('button', { name: 'Linkdən' }).first().click();
    const url = page.getByPlaceholder('https://…', { exact: true }).first();
    // a real, served image (our own storage has no CORS → the browser fetch fails → import-url fallback)
    const other = await stranger();
    const draft = await mintDraft(other);
    await url.fill(await guestUpload(other, draft));
    await url.press('Enter');
    await page.waitForTimeout(4000);
    await shot(page, 'business-guest-paste-url', 1280);
    console.log('media calls:', calls.join(', '), '→ url', page.url());
    expect(new URL(page.url()).pathname).toBe('/avtosalonlar/qosul');
  });
});
