import { afterEach, describe, expect, it, vi } from 'vitest';
import { COVER_MEDIA, validateCoverFile } from './validateCoverFile';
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
      file(png, 'image/jpeg'),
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
