import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { importMediaFromUrl, uploadFileViaPresign } from './upload';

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

  // 🐞 MEDIA-ADMIN-001: every failure becomes 'presign failed' / 'upload failed' / 'confirm failed';
  // the server's code (e.g. media.cover_dimensions with the measured size) is thrown away.
  it.fails('a refused confirm keeps the server reason (code) in the error — BUG MEDIA-ADMIN-001', async () => {
    fetchMock
      .mockResolvedValueOnce(json(200, { uploadUrl: 'https://s3.test/x', publicUrl: 'p' }))
      .mockResolvedValueOnce(new Response(null, { status: 200 }))
      .mockResolvedValueOnce(json(400, { status: 400, code: 'media.cover_dimensions' }));
    await expect(uploadFileViaPresign(file(), 'COVER')).rejects.toThrow(/media\.cover_dimensions/);
  });

  it('importMediaFromUrl posts url + mediaType with CSRF and returns the stored URL', async () => {
    fetchMock.mockResolvedValueOnce(json(200, { publicUrl: 'https://cdn/x.jpg' }));
    await expect(importMediaFromUrl('https://turbo.az/a.jpg', 'COVER')).resolves.toBe('https://cdn/x.jpg');
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toMatch(/\/media\/import-url$/);
    expect(JSON.parse(init.body)).toEqual({ url: 'https://turbo.az/a.jpg', mediaType: 'COVER' });
    expect(init.headers['X-XSRF-TOKEN']).toBe('adm+tok');
  });
});
