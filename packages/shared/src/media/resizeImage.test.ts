import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resizeImageIfNeeded } from './resizeImage';
import { LISTING_MEDIA } from './constants';

/**
 * The browser shrinks a listing photo before upload; the server then checks the uploaded file's
 * short edge against the same 640 px minimum. A 16:9 phone photo shrunk to a 1024 px long edge
 * (1920×1080 → 1024×576) was refused as "too small" (MEDIA-WEB-030). The short edge must stay at
 * the minimum whenever the original had it. Runs in node: createImageBitmap / canvas are stubbed
 * and the test reads the canvas size the photo was drawn at.
 */
let drawn: { width: number; height: number } | null;

function stubBrowser(width: number, height: number) {
  drawn = null;
  vi.stubGlobal('createImageBitmap', vi.fn(async () => ({ width, height, close: () => {} })));
  const canvas = {
    width: 0,
    height: 0,
    getContext: () => ({ drawImage: () => { drawn = { width: canvas.width, height: canvas.height }; } }),
    toBlob: (cb: (b: Blob) => void) => cb(new Blob([new Uint8Array(1000)], { type: 'image/jpeg' })),
  };
  vi.stubGlobal('document', { createElement: () => canvas });
}

const bigFile = () => new File([new Uint8Array(4_000_000)], 'phone.jpg', { type: 'image/jpeg' });
const opts = { maxBytes: LISTING_MEDIA.maxImageBytes, minShortEdgePx: LISTING_MEDIA.minImageEdgePx };

describe('resizeImageIfNeeded — the short edge never drops under the listing minimum', () => {
  beforeEach(() => { drawn = null; });
  afterEach(() => vi.unstubAllGlobals());

  it.each([
    [1920, 1080, 1138, 640],   // 16:9 phone landscape (MEDIA-WEB-030)
    [4000, 2250, 1138, 640],   // 16:9 full-resolution
    [1080, 1920, 640, 1138],   // 16:9 portrait
    [4000, 1000, 2560, 640],   // panorama 4:1
  ])('%i×%i is drawn at %i×%i', async (w, h, outW, outH) => {
    stubBrowser(w, h);
    const out = await resizeImageIfNeeded(bigFile(), opts);
    expect(drawn).toEqual({ width: outW, height: outH });
    expect(Math.min(drawn!.width, drawn!.height)).toBeGreaterThanOrEqual(LISTING_MEDIA.minImageEdgePx);
    expect(out.type).toBe('image/jpeg');
  });

  it('a 4:3 photo still gets the 1024 px long edge (its short edge stays above the minimum)', async () => {
    stubBrowser(4000, 3000);
    await resizeImageIfNeeded(bigFile(), opts);
    expect(drawn).toEqual({ width: 1024, height: 768 });
  });

  it('a photo already under the minimum is not enlarged — validation refuses it as before', async () => {
    stubBrowser(1200, 600);
    await resizeImageIfNeeded(bigFile(), opts);
    expect(drawn).toEqual({ width: 1024, height: 512 });
  });

  it('without the option the old behaviour is kept (1024 px long edge)', async () => {
    stubBrowser(1920, 1080);
    await resizeImageIfNeeded(bigFile(), { maxBytes: LISTING_MEDIA.maxImageBytes });
    expect(drawn).toEqual({ width: 1024, height: 576 });
  });
});

describe('checkOriginalListingImagePixels — the 40 MP cap holds on the original, before any shrinking', () => {
  afterEach(() => vi.unstubAllGlobals());

  it.each([
    [9000, 5000, false], // 45 MP: refused (shrinking must not let it through)
    [8000, 5000, true],  // exactly 40 MP: accepted
    [1920, 1080, true],
  ])('%i×%i → ok=%s', async (w, h, ok) => {
    vi.stubGlobal('createImageBitmap', vi.fn(async () => ({ width: w, height: h, close: () => {} })));
    const { checkOriginalListingImagePixels } = await import('./validateMediaFile');
    const res = await checkOriginalListingImagePixels(bigFile());
    expect(res.ok).toBe(ok);
    if (!ok) expect(res.error).toBe('dimensions');
  });
});
