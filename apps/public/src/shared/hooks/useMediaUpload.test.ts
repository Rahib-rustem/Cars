import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import az from '@cars/shared/i18n/translations/az';

/**
 * The browser side of presign → PUT → confirm (docs/flows/media/CASES.md MEDIA-WEB-0xx): exact
 * request shapes, the guest draftId threading, local-vs-S3 PUT credentials, the PUT retry rule,
 * the dimension cache and the user-visible error for each failure kind.
 */
const post = vi.fn();
vi.mock('@/shared/libs/api', () => ({ apiClient: { post: (...a: unknown[]) => post(...a) } }));

const validateDealerImageFile = vi.fn(async (_file: File, _kind: 'LOGO' | 'COVER') => undefined);
vi.mock('@cars/shared/media', async () => {
  const actual = await vi.importActual<typeof import('@cars/shared/media')>('@cars/shared/media');
  return {
    ...actual,
    validateDealerImageFile: (f: File, k: 'LOGO' | 'COVER') => validateDealerImageFile(f, k),
  };
});

const {
  MediaPutError, createMediaDraft, getUploadedImageDimensions, importMediaFromUrl,
  discardUpload, resolveMediaUploadErrorMessage, uploadFileViaPresign, uploadListingPhoto,
} = await import('./useMediaUpload');

const S3_PUT = 'https://cars-media-prod.s3.eu-central-1.amazonaws.com/uploads/7/photos/a.jpg?X-Amz-Signature=x';
const LOCAL_PUT = 'http://localhost:18080/api/media/local/7/photos/a.jpg';
const PUBLIC = 'http://localhost:18080/media/files/7/photos/a.jpg';

const file = (type = 'image/jpeg', name = 'car.jpg') => new File([new Uint8Array([1, 2, 3])], name, { type });
const fetchMock = vi.fn();

function presignThen(uploadUrl: string, confirm: Record<string, unknown> = {}) {
  post.mockImplementation(async (url: string) => {
    if (url === '/media/presign') return { data: { uploadUrl, publicUrl: PUBLIC } };
    if (url === '/media/confirm') return { data: { uploadUrl: PUBLIC, publicUrl: PUBLIC, ...confirm } };
    throw new Error(`unexpected ${url}`);
  });
}

beforeEach(() => {
  validateDealerImageFile.mockClear();
  vi.useFakeTimers({ shouldAdvanceTime: true });
  post.mockReset();
  fetchMock.mockReset();
  fetchMock.mockResolvedValue(new Response(null, { status: 200 }));
  vi.stubGlobal('fetch', fetchMock);
  document.cookie = 'XSRF-TOKEN=tok%3D1; path=/';
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const t = (key: string, params?: Record<string, string>) => {
  let text = (az as Record<string, string>)[key] ?? key;
  for (const [k, v] of Object.entries(params ?? {})) text = text.replace(`{{${k}}}`, v);
  return text;
};

describe('uploadListingPhoto', () => {
  it('signed-in: the raw file is the body of one POST /media/photos — no presign, no PUT, no confirm', async () => {
    post.mockResolvedValue({ data: { uploadUrl: PUBLIC, publicUrl: PUBLIC, width: 1024, height: 576 } });
    const f = file();
    const url = await uploadListingPhoto(f);
    expect(url).toBe(PUBLIC);
    expect(post).toHaveBeenCalledTimes(1);
    expect(post).toHaveBeenCalledWith('/media/photos', f, {
      params: undefined,
      headers: { 'Content-Type': 'image/jpeg' },
      timeout: 120_000,
    });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(getUploadedImageDimensions(PUBLIC)).toEqual({ width: 1024, height: 576 });
  });

  it('guest: the draftId goes as a query parameter', async () => {
    post.mockResolvedValue({ data: { uploadUrl: PUBLIC, publicUrl: PUBLIC } });
    await uploadListingPhoto(file(), 'd-1');
    expect(post.mock.calls[0][2].params).toEqual({ draftId: 'd-1' });
  });

  it('a file without a type is sent as application/octet-stream (the server decides by its bytes)', async () => {
    post.mockResolvedValue({ data: { uploadUrl: PUBLIC, publicUrl: PUBLIC } });
    await uploadListingPhoto(file(''));
    expect(post.mock.calls[0][2].headers).toEqual({ 'Content-Type': 'application/octet-stream' });
  });

  it('a refusal reaches the caller unchanged (its code carries the reason)', async () => {
    const refusal = Object.assign(new Error('400'), { response: { status: 400, data: { code: 'media.image_blurry' } } });
    post.mockRejectedValue(refusal);
    await expect(uploadListingPhoto(file())).rejects.toBe(refusal);
  });
});

describe('discardUpload', () => {
  it('posts the URL (and a guest\'s draftId) to /media/discard', async () => {
    post.mockResolvedValue({ data: undefined });
    await discardUpload(PUBLIC);
    await discardUpload(PUBLIC, 'd-1');
    expect(post).toHaveBeenNthCalledWith(1, '/media/discard', { publicUrl: PUBLIC });
    expect(post).toHaveBeenNthCalledWith(2, '/media/discard', { publicUrl: PUBLIC, draftId: 'd-1' });
  });

  it('a failure never throws (the tile is already gone) — its real cause is logged', async () => {
    const cause = new Error('403 media.not_authorized');
    post.mockRejectedValue(cause);
    await expect(discardUpload(PUBLIC)).resolves.toBeUndefined();
    expect(console.warn).toHaveBeenCalledWith(expect.stringContaining('discard failed'), PUBLIC, cause);
  });
});

describe('the declared type comes from the bytes, not the name (S4, MEDIA-MOB-032; 2026-11-15)', () => {
  const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const pngNamedJpg = () => new File([PNG], 'cover.jpg', { type: 'image/jpeg' });

  it('a listing photo saved as .jpg but PNG inside goes as image/png', async () => {
    post.mockResolvedValue({ data: { uploadUrl: PUBLIC, publicUrl: PUBLIC } });
    await uploadListingPhoto(pngNamedJpg());
    expect(post.mock.calls[0][2].headers).toEqual({ 'Content-Type': 'image/png' });
  });

  it('presign and PUT declare image/png for a PNG named .jpg', async () => {
    presignThen(S3_PUT);
    await uploadFileViaPresign(pngNamedJpg(), 'IMAGE');
    expect(post.mock.calls[0][1]).toMatchObject({ filename: 'cover.jpg', contentType: 'image/png' });
    expect(fetchMock.mock.calls[0][1].headers).toMatchObject({ 'Content-Type': 'image/png' });
  });
});

describe('uploadFileViaPresign', () => {
  it('signed-in: presign body has no draftId; S3 PUT carries only Content-Type, no cookies, no CSRF', async () => {
    presignThen(S3_PUT, { width: 1024, height: 768 });
    const url = await uploadFileViaPresign(file(), 'IMAGE');
    expect(url).toBe(PUBLIC);
    expect(post).toHaveBeenNthCalledWith(1, '/media/presign',
      { filename: 'car.jpg', contentType: 'image/jpeg', mediaType: 'IMAGE', fileSize: 3 });
    const [putUrl, init] = fetchMock.mock.calls[0];
    expect(putUrl).toBe(S3_PUT);
    expect(init).toMatchObject({ method: 'PUT', credentials: 'omit', headers: { 'Content-Type': 'image/jpeg' } });
    expect(init.headers).not.toHaveProperty('X-XSRF-TOKEN');
    expect(post).toHaveBeenNthCalledWith(2, '/media/confirm', { publicUrl: PUBLIC, mediaType: 'IMAGE' });
    expect(getUploadedImageDimensions(PUBLIC)).toEqual({ width: 1024, height: 768 });
  });

  it('guest: the same draftId goes into presign AND confirm', async () => {
    presignThen(S3_PUT);
    await uploadFileViaPresign(file(), 'IMAGE', undefined, 'd-1');
    expect(post.mock.calls[0][1]).toMatchObject({ draftId: 'd-1' });
    expect(post.mock.calls[1][1]).toEqual({ publicUrl: PUBLIC, mediaType: 'IMAGE', draftId: 'd-1' });
  });

  it('local storage (no AWS): PUT goes to our API with cookies and the CSRF header', async () => {
    presignThen(LOCAL_PUT);
    await uploadFileViaPresign(file(), 'IMAGE');
    expect(fetchMock.mock.calls[0][1]).toMatchObject({
      credentials: 'include', headers: { 'Content-Type': 'image/jpeg', 'X-XSRF-TOKEN': 'tok=1' },
    });
  });

  it('video with a trim range: confirm carries trimStartSeconds/trimEndSeconds; without range it carries none', async () => {
    presignThen(S3_PUT);
    await uploadFileViaPresign(file('video/mp4', 'v.mp4'), 'VIDEO', { trimStartSeconds: 3, trimEndSeconds: 93 }, 'd');
    expect(post.mock.calls[1][1]).toEqual({ publicUrl: PUBLIC, mediaType: 'VIDEO', trimStartSeconds: 3, trimEndSeconds: 93, draftId: 'd' });
    post.mockClear();
    await uploadFileViaPresign(file('video/mp4', 'v.mp4'), 'VIDEO');
    expect(post.mock.calls[1][1]).toEqual({ publicUrl: PUBLIC, mediaType: 'VIDEO' });
  });

  it.each(['COVER', 'LOGO'] as const)(
    '%s is validated in the browser before any request; a rejected one sends nothing',
    async (kind) => {
      presignThen(S3_PUT);
      validateDealerImageFile.mockRejectedValueOnce(new Error('too small'));
      await expect(uploadFileViaPresign(file('image/png', 'c.png'), kind)).rejects.toThrow('too small');
      expect(post).not.toHaveBeenCalled();
      await uploadFileViaPresign(file('image/png', 'c.png'), kind);
      expect(validateDealerImageFile).toHaveBeenCalledTimes(2);
      expect(validateDealerImageFile).toHaveBeenLastCalledWith(expect.any(File), kind);
    },
  );

  it('PUT 5xx and network failures are retried twice (500 ms, 1500 ms) before giving up', async () => {
    presignThen(S3_PUT);
    fetchMock
      .mockResolvedValueOnce(new Response(null, { status: 503 }))
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockResolvedValueOnce(new Response(null, { status: 200 }));
    await expect(uploadFileViaPresign(file(), 'IMAGE')).resolves.toBe(PUBLIC);
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it('PUT keeps failing → MediaPutError (network); confirm is never called', async () => {
    presignThen(S3_PUT);
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));
    const err = await uploadFileViaPresign(file(), 'IMAGE').catch((e) => e);
    expect(err).toBeInstanceOf(MediaPutError);
    expect(err.kind).toBe('network');
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(post).toHaveBeenCalledTimes(1);
  });

  // 🐞 MEDIA-WEB-012: putFileWithRetry throws MediaPutError for <500 INSIDE its own try, so the
  // catch swallows it and the 4xx is retried twice anyway (comment above the function says not).
  it.fails('PUT 4xx (expired/invalid signature) is not retried — BUG MEDIA-WEB-012', async () => {
    presignThen(S3_PUT);
    fetchMock.mockResolvedValue(new Response(null, { status: 403, statusText: 'Forbidden' }));
    const err = await uploadFileViaPresign(file(), 'IMAGE').catch((e) => e);
    expect(err).toMatchObject({ kind: 'server', status: 403 });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('createMediaDraft posts /media/draft and returns the id; importMediaFromUrl posts url + type', async () => {
    post.mockResolvedValueOnce({ data: { draftId: 'abc' } });
    await expect(createMediaDraft()).resolves.toBe('abc');
    expect(post).toHaveBeenCalledWith('/media/draft');
    post.mockResolvedValueOnce({ data: { publicUrl: PUBLIC } });
    await expect(importMediaFromUrl('https://x.az/a.jpg', 'LOGO')).resolves.toBe(PUBLIC);
    expect(post).toHaveBeenLastCalledWith('/media/import-url', { url: 'https://x.az/a.jpg', mediaType: 'LOGO' });
  });
});

describe('resolveMediaUploadErrorMessage — the user sees the real cause', () => {
  it('dropped connection vs storage refusal are told apart', () => {
    expect(resolveMediaUploadErrorMessage(new MediaPutError('network', 0, ''), 'fb', t)).toBe(t('listing.media.uploadFailedNetwork'));
    expect(resolveMediaUploadErrorMessage(new MediaPutError('server', 500, ''), 'fb', t)).toBe(t('listing.media.uploadFailedServer'));
    expect(t('listing.media.uploadFailedNetwork')).not.toBe('listing.media.uploadFailedNetwork');
  });

  it('a backend media code becomes its own text, with the measured size filled in', () => {
    const err = { isAxiosError: true, response: { status: 400, data: { status: 400, code: 'media.image_dimensions',
      params: { width: 600, height: 450, min: 640, max: 10000 } } } };
    const text = resolveMediaUploadErrorMessage(err, 'fb', t);
    expect(text).toContain('600×450');
    expect(text).toContain('640');
  });

  it.each(['media.presign_rate_limit', 'media.unsupported_type', 'media.url_forbidden_host', 'media.not_authorized'])(
    '%s has a specific message (not the fallback)', (code) => {
      const err = { isAxiosError: true, response: { status: 400, data: { status: 400, code } } };
      expect(resolveMediaUploadErrorMessage(err, 'FALLBACK', t)).not.toBe('FALLBACK');
    });

  // 🐞 MEDIA-I18N-004: no az/en/ru text → the user sees only the generic "upload failed".
  it.fails.each(['media.draft_rate_limit', 'media.draft_required', 'media.video_trim_failed',
    'media.video_trim_required', 'media.video_trim_invalid'])(
    '%s has a specific message (not the fallback) — BUG MEDIA-I18N-004', (code) => {
      const err = { isAxiosError: true, response: { status: 400, data: { status: 400, code } } };
      expect(resolveMediaUploadErrorMessage(err, 'FALLBACK', t)).not.toBe('FALLBACK');
    });
});
