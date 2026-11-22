import { afterEach, describe, expect, it, vi } from 'vitest';
import { COVER_MEDIA, LOGO_MEDIA, validateCoverFile, validateLogoFile } from './validateDealerImageFile';
const png = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
const file = (bytes: Uint8Array = png, type = 'image/png') =>
  new File([bytes], 'cover.png', { type });
afterEach(() => vi.unstubAllGlobals());
describe('cover upload validation', () => {
  it.each([
    [1010, 323],
    [2020, 646],
    [4040, 1292],
    [2216, 709], // measured on the source
    [2120, 646], // +5 % ratio edge
    [1924, 646], // −5 % ratio edge
  ])('accepts %sx%s (the 2020:646 banner ratio ± 5 %%)', async (width, height) => {
    const close = vi.fn();
    vi.stubGlobal('createImageBitmap', vi.fn().mockResolvedValue({ width, height, close }));
    await expect(validateCoverFile(file())).resolves.toBeUndefined();
    expect(close).toHaveBeenCalled();
  });
  it.each([
    [1009, 323],
    [1010, 322],
    [10001, 646],
    [8000, 5001],
  ])('rejects %sx%s', async (width, height) => {
    const close = vi.fn();
    vi.stubGlobal('createImageBitmap', vi.fn().mockResolvedValue({ width, height, close }));
    await expect(validateCoverFile(file())).rejects.toMatchObject({
      key: 'error.media.cover_dimensions',
    });
    expect(close).toHaveBeenCalled();
  });
  it.each([
    [1508, 401], // 3.76:1 — was accepted before 2026-10-31 (no ratio rule)
    [2020, 1000],
    [3000, 646],
    [1010, 1010],
  ])('rejects %sx%s: not the banner ratio', async (width, height) => {
    const close = vi.fn();
    vi.stubGlobal('createImageBitmap', vi.fn().mockResolvedValue({ width, height, close }));
    await expect(validateCoverFile(file())).rejects.toMatchObject({ key: 'error.media.cover_ratio' });
    expect(close).toHaveBeenCalled();
  });
  it('rejects empty, oversized and spoofed files before decoding', async () => {
    const decode = vi.fn();
    vi.stubGlobal('createImageBitmap', decode);
    for (const value of [
      file(new Uint8Array()),
      file(new Uint8Array(COVER_MEDIA.maxBytes + 1)),
      file(new TextEncoder().encode('<svg/>')),
    ])
      await expect(validateCoverFile(value)).rejects.toThrow();
    expect(decode).not.toHaveBeenCalled();
  });
  it('rejects decoder failure', async () => {
    vi.stubGlobal('createImageBitmap', vi.fn().mockRejectedValue(new Error('corrupt')));
    await expect(validateCoverFile(file())).rejects.toMatchObject({
      key: 'error.media.decode_failed',
    });
  });
});

// the server's logo rule (ListingMediaLimits.MIN_LOGO_EDGE_PX) — before 2026-10-31 only type/size was
// checked in the browser, a 100 px logo went up and came back refused (UPLOAD-INVENTORY INV-010)
describe('logo upload validation', () => {
  it.each([
    [120, 120],
    [352, 352],
    [1200, 120], // any shape: the server fits it into 352×352 on white
    [10000, 4000],
  ])('accepts %sx%s', async (width, height) => {
    const close = vi.fn();
    vi.stubGlobal('createImageBitmap', vi.fn().mockResolvedValue({ width, height, close }));
    await expect(validateLogoFile(file())).resolves.toBeUndefined();
    expect(close).toHaveBeenCalled();
  });
  it.each([
    [119, 400],
    [400, 119],
    [10001, 500],
    [8000, 5001], // 40 MP
  ])('rejects %sx%s', async (width, height) => {
    const close = vi.fn();
    vi.stubGlobal('createImageBitmap', vi.fn().mockResolvedValue({ width, height, close }));
    await expect(validateLogoFile(file())).rejects.toMatchObject({ key: 'error.media.logo_dimensions' });
    expect(close).toHaveBeenCalled();
  });
  it('rejects empty, oversized and spoofed files before decoding', async () => {
    const decode = vi.fn();
    vi.stubGlobal('createImageBitmap', decode);
    const cases: [File, string][] = [
      [file(new Uint8Array()), 'error.media.decode_failed'],
      [file(new Uint8Array(LOGO_MEDIA.maxBytes + 1)), 'error.media.image_too_large'],
      [file(new TextEncoder().encode('<svg/>')), 'error.media.unsupported_type'],
      [file(new TextEncoder().encode('<svg/>'), 'image/png'), 'error.media.unsupported_type'],
    ];
    for (const [value, key] of cases) await expect(validateLogoFile(value)).rejects.toMatchObject({ key });
    expect(decode).not.toHaveBeenCalled();
  });
  it('takes the type from the bytes, not the name: a PNG saved as .jpg is a PNG (2026-11-15)', async () => {
    // real salon covers come like this; before, web refused them as "unsupported format"
    const close = vi.fn();
    vi.stubGlobal('createImageBitmap', vi.fn().mockResolvedValue({ width: 352, height: 352, close }));
    await expect(validateLogoFile(new File([png], 'logo.jpg', { type: 'image/jpeg' }))).resolves.toBeUndefined();
    expect(close).toHaveBeenCalled();
  });
});
