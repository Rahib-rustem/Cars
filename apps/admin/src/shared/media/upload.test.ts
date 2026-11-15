import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { adminMediaErrorMessage, AdminMediaError, importMediaFromUrl, uploadFileViaPresign } from './upload';

/**
 * Admin panel upload helper (dealer logo/cover, admin car photos) — docs/flows/media/CASES.md
 * MEDIA-ADMIN-*. Same presign → PUT → confirm contract as the public site, with fetch.
 */
const fetchMock = vi.fn();
const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
const file = () => new File([new Uint8Array([0xff, 0xd8, 0xff])], 'logo.jpg', { type: 'image/jpeg' });

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
  document.cookie = 'XSRF-TOKEN=adm%2Btok; path=/';
});
afterEach(() => vi.unstubAllGlobals());

describe('admin uploadFileViaPresign', () => {
  it('a PNG saved as .jpg is presigned and PUT as image/png — the bytes decide (2026-11-15)', async () => {
    fetchMock
      .mockResolvedValueOnce(json(200, { uploadUrl: 'https://s3.test/u?sig', publicUrl: 'https://cdn/u.png' }))
      .mockResolvedValueOnce(new Response(null, { status: 200 }))
      .mockResolvedValueOnce(json(200, { publicUrl: 'https://cdn/u.png' }));
    const png = new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])], 'cover.jpg', { type: 'image/jpeg' });
    await uploadFileViaPresign(png, 'IMAGE');
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toMatchObject({ contentType: 'image/png' });
    expect(fetchMock.mock.calls[1][1].headers).toMatchObject({ 'Content-Type': 'image/png' });
  });

  it('presign (CSRF, cookies) → S3 PUT (no cookies, no CSRF) → confirm; returns the public URL', async () => {
    fetchMock
      .mockResolvedValueOnce(json(200, { uploadUrl: 'https://s3.test/uploads/1/photos/a.jpg?sig', publicUrl: 'https://cdn/uploads/1/photos/a.jpg' }))
      .mockResolvedValueOnce(new Response(null, { status: 200 }))
      .mockResolvedValueOnce(json(200, { publicUrl: 'https://cdn/uploads/1/photos/a.jpg' }));
    await expect(uploadFileViaPresign(file(), 'LOGO')).resolves.toBe('https://cdn/uploads/1/photos/a.jpg');

    const [presignUrl, presignInit] = fetchMock.mock.calls[0];
    expect(presignUrl).toMatch(/\/media\/presign$/);
    expect(presignInit).toMatchObject({ method: 'POST', credentials: 'include' });
    expect(presignInit.headers['X-XSRF-TOKEN']).toBe('adm+tok');
    expect(JSON.parse(presignInit.body)).toEqual({ filename: 'logo.jpg', contentType: 'image/jpeg', mediaType: 'LOGO', fileSize: 3 });

    const [, putInit] = fetchMock.mock.calls[1];
    expect(putInit).toMatchObject({ method: 'PUT', credentials: 'omit', headers: { 'Content-Type': 'image/jpeg' } });
    expect(putInit.headers).not.toHaveProperty('X-XSRF-TOKEN');

    expect(JSON.parse(fetchMock.mock.calls[2][1].body)).toEqual({ publicUrl: 'https://cdn/uploads/1/photos/a.jpg', mediaType: 'LOGO' });
  });

  it('local storage: PUT goes to our API with cookies and the CSRF header', async () => {
    fetchMock
      .mockResolvedValueOnce(json(200, { uploadUrl: 'http://localhost:8080/api/media/local/1/photos/a.jpg', publicUrl: 'p' }))
      .mockResolvedValueOnce(new Response(null, { status: 200 }))
      .mockResolvedValueOnce(json(200, { publicUrl: 'p' }));
    await uploadFileViaPresign(file());
    expect(fetchMock.mock.calls[1][1]).toMatchObject({ credentials: 'include', headers: { 'X-XSRF-TOKEN': 'adm+tok' } });
  });

  it('a failing step stops the chain (no confirm after a failed PUT)', async () => {
    fetchMock
      .mockResolvedValueOnce(json(200, { uploadUrl: 'https://s3.test/x', publicUrl: 'p' }))
      .mockResolvedValueOnce(new Response(null, { status: 403 }));
    await expect(uploadFileViaPresign(file())).rejects.toThrow();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  // MEDIA-ADMIN-001 (fixed 2026-10-31): every failure used to become 'presign failed' / 'upload failed' /
  // 'confirm failed'; the server's code (e.g. media.cover_ratio) was thrown away.
  it('a refused confirm keeps the server reason (code) and shows its own message', async () => {
    fetchMock
      .mockResolvedValueOnce(json(200, { uploadUrl: 'https://s3.test/x', publicUrl: 'p' }))
      .mockResolvedValueOnce(new Response(null, { status: 200 }))
      .mockResolvedValueOnce(json(400, { status: 400, code: 'media.cover_ratio' }));
    const err = await uploadFileViaPresign(file(), 'COVER').catch((e: unknown) => e);
    expect(err).toBeInstanceOf(AdminMediaError);
    expect((err as AdminMediaError).step).toBe('confirm');
    expect(String(err)).toMatch(/media\.cover_ratio/);
    expect(adminMediaErrorMessage(err)).toMatch(/banner/);
  });

  it('a refused import and a refused presign keep their codes too', async () => {
    fetchMock.mockResolvedValueOnce(json(400, { status: 400, code: 'media.url_forbidden_host' }));
    const imported = await importMediaFromUrl('https://images.example.com/a.jpg', 'LOGO').catch((e: unknown) => e);
    expect(imported).toMatchObject({ step: 'import', status: 400, data: { code: 'media.url_forbidden_host' } });
    fetchMock.mockResolvedValueOnce(json(429, { status: 429, code: 'media.presign_rate_limit' }));
    const presign = await uploadFileViaPresign(file()).catch((e: unknown) => e);
    expect(adminMediaErrorMessage(presign)).toMatch(/çox sayda/);
  });

  it('a video is confirmed with its trim range', async () => {
    fetchMock
      .mockResolvedValueOnce(json(200, { uploadUrl: 'https://s3.test/v', publicUrl: 'https://cdn/v.mp4' }))
      .mockResolvedValueOnce(new Response(null, { status: 200 }))
      .mockResolvedValueOnce(json(200, { publicUrl: 'https://cdn/v.mp4' }));
    const video = new File([new Uint8Array([0, 0, 0, 0x18, 0x66, 0x74, 0x79, 0x70])], 'car.mp4', { type: 'video/mp4' });
    await uploadFileViaPresign(video, 'VIDEO', { trimStartSeconds: 10, trimEndSeconds: 100 });
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toMatchObject({ mediaType: 'VIDEO', contentType: 'video/mp4' });
    expect(JSON.parse(fetchMock.mock.calls[2][1].body)).toEqual({
      publicUrl: 'https://cdn/v.mp4', mediaType: 'VIDEO', trimStartSeconds: 10, trimEndSeconds: 100,
    });
  });

  it('importMediaFromUrl posts url + mediaType with CSRF and returns the stored URL', async () => {
    fetchMock.mockResolvedValueOnce(json(200, { publicUrl: 'https://cdn/x.jpg' }));
    await expect(importMediaFromUrl('https://images.example.com/a.jpg', 'COVER')).resolves.toBe('https://cdn/x.jpg');
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toMatch(/\/media\/import-url$/);
    expect(JSON.parse(init.body)).toEqual({ url: 'https://images.example.com/a.jpg', mediaType: 'COVER' });
    expect(init.headers['X-XSRF-TOKEN']).toBe('adm+tok');
  });
});
