import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * Listing photo/video client rules (validateListingImageFile / validateListingVideoFile, magic
 * bytes, error keys) — docs/flows/media/CASES.md MEDIA-CLIENT-*. These rules are frozen by the
 * owner: the tests pin them, they never change them. Decoding is stubbed (no canvas/media
 * pipeline in node); the quality heuristic is stubbed so each case isolates one rule.
 */
const quality = vi.fn<(bitmap: unknown) => string | null>(() => null);
vi.mock('./imageQuality', () => ({ inspectImageQuality: (b: unknown) => quality(b) }));

const {
  LISTING_MEDIA,
  listingImageErrorKey,
  listingVideoErrorKey,
  sniffImageContentType,
  sniffVideoContentType,
  validateListingImageFile,
  validateListingVideoFile,
} = await import('./index');

const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0x10, 0x4a, 0x46, 0x49, 0x46, 0, 1, 1, 0, 0, 1]);
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0x0d, 0x49, 0x48, 0x44, 0x52]);
const WEBP = new Uint8Array([0x52, 0x49, 0x46, 0x46, 1, 0, 0, 0, 0x57, 0x45, 0x42, 0x50, 0x56, 0x50, 0x38, 0x20]);

function ftyp(major: string, ...compatible: string[]): Uint8Array {
  const brands = [major, '\0\0\0\0', ...compatible].join('');
  const out = new Uint8Array(8 + brands.length);
  out.set([0, 0, 0, out.length, 0x66, 0x74, 0x79, 0x70]);
  for (let i = 0; i < brands.length; i++) out[8 + i] = brands.charCodeAt(i);
  return out;
}

function fileOf(header: Uint8Array, type: string, size = header.length, name = 'f'): File {
  const bytes = new Uint8Array(Math.max(size, header.length));
  bytes.set(header);
  return new File([bytes], name, { type });
}

/** A File whose .size is huge without allocating it. */
function sizedFile(header: Uint8Array, type: string, size: number): File {
  const f = fileOf(header, type);
  Object.defineProperty(f, 'size', { value: size });
  return f;
}

function bitmap(width: number, height: number) {
  const close = vi.fn();
  vi.stubGlobal('createImageBitmap', vi.fn().mockResolvedValue({ width, height, close }));
  return close;
}

beforeEach(() => quality.mockReturnValue(null));
afterEach(() => vi.unstubAllGlobals());

describe('listing limits (mirror of backend ListingMediaLimits)', () => {
  it('3–25 photos, 1 video, 10 MB / 200 MB, 640..10000 px, 5..90 s, trim up to 600 s, jpeg/png/webp, mp4/mov', () => {
    expect(LISTING_MEDIA).toMatchObject({
      minImages: 3, maxImages: 25, maxVideos: 1,
      maxImageBytes: 10 * 1024 * 1024, maxVideoBytes: 200 * 1024 * 1024,
      minImageEdgePx: 640, maxImageEdgePx: 10_000,
      minVideoSeconds: 5, maxVideoSeconds: 90, maxRawVideoSecondsBeforeTrim: 600,
    });
    expect([...LISTING_MEDIA.imageTypes]).toEqual(['image/jpeg', 'image/png', 'image/webp']);
    expect([...LISTING_MEDIA.videoTypes]).toEqual(['video/mp4', 'video/quicktime']);
  });
});

describe('magic bytes (mirror of backend MediaMagicBytes)', () => {
  it('jpeg, png, webp are recognised; text, gif, svg, pdf and a truncated header are not images', () => {
    expect(sniffImageContentType(JPEG)).toBe('image/jpeg');
    expect(sniffImageContentType(PNG)).toBe('image/png');
    expect(sniffImageContentType(WEBP)).toBe('image/webp');
    for (const bad of ['hello world!!!!', 'GIF89a......', '<svg xmlns=', '%PDF-1.7 ....']) {
      expect(sniffImageContentType(new TextEncoder().encode(bad)), bad).toBe('');
    }
    expect(sniffImageContentType(new Uint8Array([0xff, 0xd8]))).toBe('');
  });

  it('mp4 brands → video/mp4, qt → video/quicktime, heic/m4a and non-ftyp → refused', () => {
    expect(sniffVideoContentType(ftyp('isom', 'mp41'))).toBe('video/mp4');
    expect(sniffVideoContentType(ftyp('mp42'))).toBe('video/mp4');
    expect(sniffVideoContentType(ftyp('qt  '))).toBe('video/quicktime');
    expect(sniffVideoContentType(ftyp('xxxx', 'avc1'))).toBe('video/mp4');
    expect(sniffVideoContentType(ftyp('heic'))).toBe('');
    expect(sniffVideoContentType(ftyp('heic', 'isom'))).toBe(''); // HEIC still image with an mp4 compatible brand
    expect(sniffVideoContentType(ftyp('M4A '))).toBe('');
    expect(sniffVideoContentType(ftyp('xxxx', 'mif1', 'isom'))).toBe('');
    expect(sniffVideoContentType(JPEG)).toBe('');
  });
});

describe('validateListingImageFile', () => {
  it('accepts jpeg, png and webp at exactly 640 px short edge, and closes the bitmap', async () => {
    for (const [header, type] of [[JPEG, 'image/jpeg'], [PNG, 'image/png'], [WEBP, 'image/webp']] as const) {
      const close = bitmap(640, 640);
      await expect(validateListingImageFile(fileOf(header, type))).resolves.toEqual({ ok: true });
      expect(close).toHaveBeenCalled();
    }
  });

  it('empty file → empty; 10 MB is ok, 10 MB + 1 → size (checked before decoding)', async () => {
    const decode = vi.fn();
    vi.stubGlobal('createImageBitmap', decode);
    await expect(validateListingImageFile(new File([], 'e.jpg', { type: 'image/jpeg' }))).resolves.toEqual({ ok: false, error: 'empty' });
    await expect(validateListingImageFile(sizedFile(JPEG, 'image/jpeg', LISTING_MEDIA.maxImageBytes + 1)))
      .resolves.toEqual({ ok: false, error: 'size' });
    expect(decode).not.toHaveBeenCalled();
    bitmap(800, 700);
    await expect(validateListingImageFile(sizedFile(JPEG, 'image/jpeg', LISTING_MEDIA.maxImageBytes)))
      .resolves.toEqual({ ok: true });
  });

  it('the bytes decide the type, not the name (S4, MEDIA-MOB-032; 2026-11-15)', async () => {
    bitmap(800, 700);
    // not an image → type, whatever the name says
    await expect(validateListingImageFile(fileOf(new TextEncoder().encode('not an image at all'), 'image/jpeg')))
      .resolves.toEqual({ ok: false, error: 'type' });
    // a real JPEG / PNG under the wrong name is accepted — before 2026-11-15 web refused it
    await expect(validateListingImageFile(fileOf(JPEG, 'image/gif'))).resolves.toEqual({ ok: true });
    await expect(validateListingImageFile(fileOf(PNG, 'image/jpeg'))).resolves.toEqual({ ok: true });
    // no declared type (some pickers) → bytes decide
    await expect(validateListingImageFile(fileOf(PNG, ''))).resolves.toEqual({ ok: true });
  });

  it('short edge 639 or long edge 10001 → dimensions', async () => {
    bitmap(639, 2000);
    await expect(validateListingImageFile(fileOf(JPEG, 'image/jpeg'))).resolves.toEqual({ ok: false, error: 'dimensions' });
    bitmap(10_001, 2000);
    await expect(validateListingImageFile(fileOf(JPEG, 'image/jpeg'))).resolves.toEqual({ ok: false, error: 'dimensions' });
    bitmap(10_000, 640);
    await expect(validateListingImageFile(fileOf(JPEG, 'image/jpeg'))).resolves.toEqual({ ok: true });
  });

  it('40 MP cap, same as the server: 8000×5000 passes, 8000×6000 → dimensions (MEDIA-PARITY-003 closed)', async () => {
    bitmap(8000, 5000);
    await expect(validateListingImageFile(fileOf(JPEG, 'image/jpeg'))).resolves.toEqual({ ok: true });
    bitmap(8000, 6000);
    await expect(validateListingImageFile(fileOf(JPEG, 'image/jpeg'))).resolves.toEqual({ ok: false, error: 'dimensions' });
  });

  it('a 60 MB pick is refused from its size alone — never decoded, header never read', async () => {
    const decode = vi.fn();
    vi.stubGlobal('createImageBitmap', decode);
    const huge = sizedFile(JPEG, 'image/jpeg', 60 * 1024 * 1024);
    const slice = vi.spyOn(huge, 'slice');
    await expect(validateListingImageFile(huge)).resolves.toEqual({ ok: false, error: 'size' });
    expect(decode).not.toHaveBeenCalled();
    expect(slice).not.toHaveBeenCalled();
  });

  it.each(['blur', 'framed', 'screenshot'] as const)('quality heuristic %s → that error', async (issue) => {
    bitmap(1200, 900);
    quality.mockReturnValue(issue);
    await expect(validateListingImageFile(fileOf(JPEG, 'image/jpeg'))).resolves.toEqual({ ok: false, error: issue });
  });

  it('a decoder failure is reported as type, not as success', async () => {
    vi.stubGlobal('createImageBitmap', vi.fn().mockRejectedValue(new Error('decode')));
    await expect(validateListingImageFile(fileOf(JPEG, 'image/jpeg'))).resolves.toEqual({ ok: false, error: 'type' });
  });
});

describe('validateListingVideoFile (no DOM: duration probe is skipped)', () => {
  it('mp4 and mov with matching bytes pass; empty → empty; 200 MB + 1 → size', async () => {
    await expect(validateListingVideoFile(fileOf(ftyp('isom'), 'video/mp4'))).resolves.toEqual({ ok: true });
    await expect(validateListingVideoFile(fileOf(ftyp('qt  '), 'video/quicktime'))).resolves.toEqual({ ok: true });
    await expect(validateListingVideoFile(new File([], 'v.mp4', { type: 'video/mp4' }))).resolves.toEqual({ ok: false, error: 'empty' });
    await expect(validateListingVideoFile(sizedFile(ftyp('isom'), 'video/mp4', LISTING_MEDIA.maxVideoBytes + 1)))
      .resolves.toEqual({ ok: false, error: 'size' });
  });

  it('heic bytes or plain text → type; an MP4 under another name is an MP4 (bytes decide, 2026-11-15)', async () => {
    await expect(validateListingVideoFile(fileOf(ftyp('isom'), 'video/webm'))).resolves.toEqual({ ok: true });
    await expect(validateListingVideoFile(fileOf(ftyp('heic'), 'video/mp4'))).resolves.toEqual({ ok: false, error: 'type' });
    await expect(validateListingVideoFile(fileOf(new TextEncoder().encode('just some text here'), 'video/mp4')))
      .resolves.toEqual({ ok: false, error: 'type' });
  });
});

describe('error keys shown to the user', () => {
  it('every image/video error maps to its own listing.media.* text; unknown → type', () => {
    expect(listingImageErrorKey('empty')).toBe('listing.media.imageEmpty');
    expect(listingImageErrorKey('size')).toBe('listing.media.imageSize');
    expect(listingImageErrorKey('dimensions')).toBe('listing.media.imageDimensions');
    expect(listingImageErrorKey('blur')).toBe('listing.media.imageBlurry');
    expect(listingImageErrorKey('framed')).toBe('listing.media.imageFramed');
    expect(listingImageErrorKey('screenshot')).toBe('listing.media.imageScreenshot');
    expect(listingImageErrorKey('type')).toBe('listing.media.imageType');
    expect(listingVideoErrorKey('empty')).toBe('listing.media.videoEmpty');
    expect(listingVideoErrorKey('size')).toBe('listing.media.videoSize');
    expect(listingVideoErrorKey('duration')).toBe('listing.media.videoDuration');
    expect(listingVideoErrorKey('type')).toBe('listing.media.videoType');
  });
});
