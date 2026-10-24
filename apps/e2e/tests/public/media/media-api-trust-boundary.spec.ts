import fs from 'node:fs';
import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { authenticateBuyer } from '../helpers/auth';
import { fixture } from '../../support/media';

/**
 * The server, not the browser, is the trust boundary for uploads: a client can skip the UI's
 * resize/validation entirely. These calls do exactly that — presign → PUT → confirm by hand — and
 * assert the backend still refuses what the rules forbid (ListingMediaLimits, MediaService).
 */

async function csrfHeader(req: APIRequestContext): Promise<Record<string, string>> {
  const { headerName, token } = await (await req.get('/api/auth/csrf')).json();
  return { [headerName]: token };
}

async function presign(page: Page, body: Record<string, unknown>) {
  return page.request.post('/api/media/presign', { headers: await csrfHeader(page.request), data: body });
}

/** PUT the bytes to the presigned (local) upload URL, then ask the server to confirm. */
async function putAndConfirm(page: Page, presigned: { uploadUrl: string; publicUrl: string }, bytes: Buffer,
  contentType: string, mediaType: 'IMAGE' | 'VIDEO') {
  const csrf = await csrfHeader(page.request);
  const put = await page.request.put(presigned.uploadUrl, { headers: { 'Content-Type': contentType, ...csrf }, data: bytes });
  const confirm = await page.request.post('/api/media/confirm', {
    headers: await csrfHeader(page.request), data: { publicUrl: presigned.publicUrl, mediaType },
  });
  return { put, confirm };
}

test.describe('media upload — server-side rules hold without the browser', () => {
  test.beforeEach(async ({ page }) => {
    await authenticateBuyer(page);
  });

  test('presign refuses an image declared above 10 MB, a video above 200 MB and a non-media type', async ({ page }) => {
    for (const body of [
      { filename: 'big.jpg', contentType: 'image/jpeg', mediaType: 'IMAGE', fileSize: 12 * 1024 * 1024 },
      { filename: 'big.mp4', contentType: 'video/mp4', mediaType: 'VIDEO', fileSize: 250 * 1024 * 1024 },
      { filename: 'doc.pdf', contentType: 'application/pdf', mediaType: 'IMAGE', fileSize: 1024 },
    ]) {
      const res = await presign(page, body);
      expect(res.status(), JSON.stringify(body)).toBeGreaterThanOrEqual(400);
      expect(res.status()).toBeLessThan(500);
    }
  });

  test('a valid photo goes presign → PUT → confirm and comes back display-sized (≤1024 px, same aspect)', async ({ page }) => {
    const photo = fixture('photo-1-1600x1200.jpg');
    const res = await presign(page, { filename: 'p.jpg', contentType: 'image/jpeg', mediaType: 'IMAGE', fileSize: photo.bytes });
    expect(res.ok()).toBeTruthy();
    const { put, confirm } = await putAndConfirm(page, await res.json(), fs.readFileSync(photo.path), 'image/jpeg', 'IMAGE');
    expect(put.ok()).toBeTruthy();
    expect(confirm.ok()).toBeTruthy();
    const confirmed = await confirm.json();
    // listing photos are re-encoded for display: long edge ≤ 1024 px (MediaService
    // LISTING_DISPLAY_MAX_EDGE_PX), aspect ratio kept — 1600x1200 → 1024x768
    expect(Math.max(confirmed.width, confirmed.height)).toBeLessThanOrEqual(1024);
    expect(confirmed.width / confirmed.height).toBeCloseTo(1600 / 1200, 2);
  });

  test('an EXIF-rotated photo uploaded directly (no browser re-encode — e.g. the mobile app) is stored upright', async ({ page }) => {
    // The browser path normalizes orientation itself before upload, so only a direct upload proves
    // the server's own ExifOrientation step (MediaService.normalizeListingImage).
    const rotated = fixture('photo-exif-rotated-6.jpg');
    const res = await presign(page, { filename: 'r.jpg', contentType: 'image/jpeg', mediaType: 'IMAGE', fileSize: rotated.bytes });
    expect(res.ok()).toBeTruthy();
    const presigned = await res.json();
    const { confirm } = await putAndConfirm(page, presigned, fs.readFileSync(rotated.path), 'image/jpeg', 'IMAGE');
    expect(confirm.ok()).toBeTruthy();
    const confirmed = await confirm.json();
    expect(confirmed.height, `confirmed ${confirmed.width}x${confirmed.height}`).toBeGreaterThan(confirmed.width);
    // and the stored file itself is portrait pixels (EXIF is gone after the server re-encode)
    await page.goto('/');
    const size = await page.evaluate((src) => new Promise<{ w: number; h: number }>((resolve, reject) => {
      const img = new Image();
      img.style.imageOrientation = 'none'; // read the stored pixels, ignore any EXIF tag
      img.onload = () => resolve({ w: img.naturalWidth, h: img.naturalHeight });
      img.onerror = () => reject(new Error('load failed'));
      img.src = src;
    }), presigned.publicUrl);
    expect(size.h, `stored ${size.w}x${size.h}`).toBeGreaterThan(size.w);
  });

  test('lying about the size: declared 1 MB, uploaded 12 MB → refused at PUT or confirm', async ({ page }) => {
    const big = fixture('photo-too-big-bytes.jpg');
    const res = await presign(page, { filename: 'small.jpg', contentType: 'image/jpeg', mediaType: 'IMAGE', fileSize: 1024 * 1024 });
    expect(res.ok()).toBeTruthy();
    const { put, confirm } = await putAndConfirm(page, await res.json(), fs.readFileSync(big.path), 'image/jpeg', 'IMAGE');
    expect(put.ok() && confirm.ok(), `PUT ${put.status()} / confirm ${confirm.status()}`).toBe(false);
  });

  test('spoofed type: text bytes declared as image/jpeg → confirm refuses (magic bytes)', async ({ page }) => {
    const fake = fixture('fake-image.jpg');
    const res = await presign(page, { filename: 'x.jpg', contentType: 'image/jpeg', mediaType: 'IMAGE', fileSize: fake.bytes });
    expect(res.ok()).toBeTruthy();
    const { put, confirm } = await putAndConfirm(page, await res.json(), fs.readFileSync(fake.path), 'image/jpeg', 'IMAGE');
    expect(put.ok() && confirm.ok(), `PUT ${put.status()} / confirm ${confirm.status()}`).toBe(false);
  });

  test('a photo below 640 px uploaded directly is refused by confirm', async ({ page }) => {
    const small = fixture('photo-too-small-600x450.jpg');
    const res = await presign(page, { filename: 's.jpg', contentType: 'image/jpeg', mediaType: 'IMAGE', fileSize: small.bytes });
    expect(res.ok()).toBeTruthy();
    const { confirm } = await putAndConfirm(page, await res.json(), fs.readFileSync(small.path), 'image/jpeg', 'IMAGE');
    expect(confirm.ok(), `confirm ${confirm.status()}`).toBe(false);
  });

  test('a 4 s video uploaded directly is refused by confirm', async ({ page }) => {
    const v = fixture('video-4s-too-short.mp4');
    const res = await presign(page, { filename: 'v.mp4', contentType: 'video/mp4', mediaType: 'VIDEO', fileSize: v.bytes });
    expect(res.ok()).toBeTruthy();
    const { confirm } = await putAndConfirm(page, await res.json(), fs.readFileSync(v.path), 'video/mp4', 'VIDEO');
    expect(confirm.ok(), `confirm ${confirm.status()}`).toBe(false);
  });
});
