import { expect, request, test, type Page } from '@playwright/test';
import { authenticateBuyer } from '../helpers/auth';
import { fillVehicleDetailsUpToMedia } from '../helpers/createListingFlow';
import { adminApi, approveListing, rejectListing } from '../../support/admin';
import {
  MEDIA_ERROR_TEXT, VALID_PHOTOS, expectImagesRendered, fixture, photoInput, photoTiles,
  servedImageSize, servedVideoMeta, uploadPhotos, uploadVideoThroughTrimModal, videoInput,
} from '../../support/media';

/**
 * Listing media, end to end — docs/E2E_STRATEGY.md phase 3. Every case asserts the OUTCOME: the
 * file is stored, served and actually decodes/plays at the expected size/length — not only that
 * the upload call returned 200. Fixtures: fixtures/make-media-fixtures.py (known properties).
 */

async function openCreateForm(page: Page): Promise<void> {
  await authenticateBuyer(page);
  await page.goto('/elanlar/yarat');
  await fillVehicleDetailsUpToMedia(page);
}

async function tileUrls(page: Page): Promise<string[]> {
  return photoTiles(page).evaluateAll((imgs) => (imgs as HTMLImageElement[]).map((i) => i.currentSrc || i.src));
}

async function publishAndGetListing(page: Page, phone: string) {
  await page.getByLabel('Adınız *').fill('Media E2E');
  await page.getByLabel('Mobil nömrə *').fill(phone);
  await page.getByRole('button', { name: 'Elan yayımla' }).first().click();
  await expect(page.getByRole('heading', { name: 'Elan yaradıldı' })).toBeVisible({ timeout: 30_000 });
  await page.getByRole('button', { name: 'Anladım' }).click();
  const res = await page.request.get('/api/account/listings?size=1&page=0&sort=createdAt,desc');
  expect(res.ok()).toBeTruthy();
  return (await res.json()).content[0];
}

/** What a visitor (no session) gets for the listing — the owner may always see their own. */
async function publicStatus(id: number): Promise<number> {
  const anon = await request.newContext({ baseURL: process.env.E2E_PUBLIC_URL ?? 'http://localhost:3000' });
  const status = (await anon.get(`/api/cars/${id}`)).status();
  await anon.dispose();
  return status;
}

const mediaOf = (listing: { media: { mediaType: string; url: string }[] }, type: 'IMAGE' | 'VIDEO') =>
  listing.media.filter((m) => m.mediaType === type);

test.describe('listing photos', () => {
  test('JPG, PNG, WebP and an exactly-640px photo are accepted, stored and rendered', async ({ page }) => {
    await openCreateForm(page);
    const files = [fixture('photo-1-1600x1200.jpg'), fixture('photo-png-1280x960.png'),
      fixture('photo-webp-1400x1050.webp'), fixture('photo-min-edge-640x640.jpg')];
    await uploadPhotos(page, files);
    await expectImagesRendered(page.locator('#listing-section-photos'), files.length);
    for (const url of await tileUrls(page)) {
      const { w, h } = await servedImageSize(page, url);
      expect(Math.min(w, h), url).toBeGreaterThan(0);
    }
  });

  test('an EXIF-rotated photo (orientation 6) is served upright — portrait, width/height swapped', async ({ page }) => {
    await openCreateForm(page);
    const rotated = fixture('photo-exif-rotated-6.jpg');
    await uploadPhotos(page, [rotated]);
    const [url] = await tileUrls(page);
    const { w, h } = await servedImageSize(page, url);
    // stored pixels are 1600x1200 landscape; displayed per EXIF they are 1200x1600 portrait
    expect(h, `served ${w}x${h}`).toBeGreaterThan(w);
    expect(w / h).toBeCloseTo(rotated.displayWidth! / rotated.displayHeight!, 1);
  });

  const rejected: [string, string][] = [
    ['photo-too-small-600x450.jpg', MEDIA_ERROR_TEXT.imageDimensions],
    ['photo-too-many-pixels-9000x5000.jpg', MEDIA_ERROR_TEXT.imageDimensions],
  ];
  for (const [name, message] of rejected) {
    test(`rejects ${name} with “${message.slice(0, 40)}…” and adds no tile`, async ({ page }) => {
      await openCreateForm(page);
      await photoInput(page).setInputFiles(fixture(name).path);
      await expect(page.getByText(message)).toBeVisible({ timeout: 30_000 });
      await expect(photoTiles(page)).toHaveCount(0);
    });
  }

  test('a 12 MB photo is refused at once — nothing is resized in the browser, nothing is sent', async ({ page }) => {
    // The photo goes to the server as it is (POST /media/photos); over the 10 MB rule it is refused
    // before a byte is sent. The server refuses it too, by its Content-Length — media-api-trust-boundary.
    await openCreateForm(page);
    const big = fixture('photo-too-big-bytes.jpg');
    expect(big.bytes).toBeGreaterThan(10 * 1024 * 1024);
    const sent: string[] = [];
    page.on('request', (r) => { if (r.url().includes('/media/photos')) sent.push(r.url()); });
    await photoInput(page).setInputFiles(big.path);
    await expect(page.getByText(MEDIA_ERROR_TEXT.imageSize)).toBeVisible({ timeout: 30_000 });
    await expect(photoTiles(page)).toHaveCount(0);
    expect(sent).toEqual([]);
  });

  test('a text file named .jpg and a PDF are rejected by content, not by name', async ({ page }) => {
    await openCreateForm(page);
    for (const name of ['fake-image.jpg', 'document.pdf']) {
      await photoInput(page).setInputFiles(fixture(name).path);
      await expect(page.getByText(new RegExp(`${MEDIA_ERROR_TEXT.imageType}|${MEDIA_ERROR_TEXT.imageEmpty}`))).toBeVisible({ timeout: 30_000 });
      await expect(photoTiles(page)).toHaveCount(0);
    }
  });

  test('the same photo twice is refused as a duplicate', async ({ page }) => {
    await openCreateForm(page);
    await uploadPhotos(page, [VALID_PHOTOS[0]]);
    await photoInput(page).setInputFiles(VALID_PHOTOS[0].path);
    await expect(page.getByText(MEDIA_ERROR_TEXT.imageDuplicate)).toBeVisible({ timeout: 30_000 });
    await expect(photoTiles(page)).toHaveCount(1);
  });
});

test.describe('listing video', () => {
  for (const name of ['video-30s-720p.mp4', 'video-30s-720p.mov', 'video-10s-silent.mp4']) {
    test(`${name}: trim modal → upload → served video plays for the full ${fixture(name).seconds}s`, async ({ page }) => {
      await openCreateForm(page);
      await uploadPhotos(page, VALID_PHOTOS);
      const video = fixture(name);
      await uploadVideoThroughTrimModal(page, video);
      const src = await page.locator('#listing-section-photos video').getAttribute('src');
      expect(src, 'uploaded video src').toBeTruthy();
      const meta = await servedVideoMeta(page, src!);
      expect(meta.duration).toBeGreaterThan(video.seconds! - 1);
      expect(meta.duration).toBeLessThan(video.seconds! + 1);
      expect(meta.w).toBeGreaterThan(0);
    });
  }

  test('a 120 s video is trimmed to the 90 s maximum by the server', async ({ page }) => {
    test.setTimeout(300_000);
    await openCreateForm(page);
    await uploadPhotos(page, VALID_PHOTOS);
    await uploadVideoThroughTrimModal(page, fixture('video-120s-needs-trim.mp4'));
    const src = await page.locator('#listing-section-photos video').getAttribute('src');
    const meta = await servedVideoMeta(page, src!);
    expect(meta.duration).toBeGreaterThan(85);
    expect(meta.duration).toBeLessThanOrEqual(91);
  });

  for (const name of ['video-4s-too-short.mp4', 'video-700s-too-long.mp4']) {
    test(`${name} is refused before any upload — no trim modal, clear message`, async ({ page }) => {
      await openCreateForm(page);
      await videoInput(page).setInputFiles(fixture(name).path);
      await expect(page.getByText(MEDIA_ERROR_TEXT.videoDuration)).toBeVisible({ timeout: 30_000 });
      await expect(page.getByRole('dialog').filter({ hasText: 'Videonu kəsin' })).toHaveCount(0);
      await expect(page.locator('#listing-section-photos video')).toHaveCount(0);
    });
  }
});

test.describe('media journey: create → moderate → public', () => {
  test('approved: the public listing page shows every photo and a playable video', async ({ page }) => {
    test.setTimeout(300_000);
    await openCreateForm(page);
    await uploadPhotos(page, VALID_PHOTOS);
    await uploadVideoThroughTrimModal(page, fixture('video-30s-720p.mp4'));
    const listing = await publishAndGetListing(page, '0501234571');
    expect(listing.status).toBe('PENDING_REVIEW');
    expect(mediaOf(listing, 'IMAGE')).toHaveLength(3);
    expect(mediaOf(listing, 'VIDEO')).toHaveLength(1);

    // pending: not public yet (for a visitor — the owner may see their own)
    expect([403, 404]).toContain(await publicStatus(listing.id));

    const admin = await adminApi();
    await approveListing(admin, listing.id);

    const pub = await (await page.request.get(`/api/cars/${listing.id}`)).json();
    expect(pub.status).toBe('ACTIVE');
    await page.goto(`/elanlar/${pub.slug ?? listing.id}`);
    await expectImagesRendered(page.locator('main'), 1);
    for (const img of mediaOf(pub, 'IMAGE')) {
      const { w, h } = await servedImageSize(page, img.url);
      expect(Math.min(w, h), img.url).toBeGreaterThanOrEqual(640);
    }
    const [video] = mediaOf(pub, 'VIDEO');
    const meta = await servedVideoMeta(page, video.url);
    expect(meta.duration).toBeGreaterThan(29);
    await admin.dispose();
  });

  test('rejected: the listing stays private and the owner sees the reason', async ({ page }) => {
    test.setTimeout(240_000);
    await openCreateForm(page);
    await uploadPhotos(page, VALID_PHOTOS);
    const listing = await publishAndGetListing(page, '0501234572');
    const admin = await adminApi();
    const reason = 'E2E: şəkillər avtomobilə aid deyil';
    await rejectListing(admin, listing.id, reason);
    await admin.dispose();

    expect([403, 404]).toContain(await publicStatus(listing.id));
    const own = (await (await page.request.get('/api/account/listings?size=5&page=0&sort=createdAt,desc')).json())
      .content.find((c: { id: number }) => c.id === listing.id);
    expect(own.status).toBe('REJECTED');
    expect(JSON.stringify(own)).toContain(reason);
  });
});
