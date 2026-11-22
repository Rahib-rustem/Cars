import { describe, expect, it } from 'vitest';
import { contentTypeFromBytes } from './sniffMedia';

const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0x10]);
const MP4 = new Uint8Array([0, 0, 0, 0x18, 0x66, 0x74, 0x79, 0x70, 0x69, 0x73, 0x6f, 0x6d]);

describe('contentTypeFromBytes — the upload type comes from the bytes, not the name (S4, MEDIA-MOB-032)', () => {
  it('a PNG named .jpg is image/png', async () => {
    expect(await contentTypeFromBytes(new File([PNG], 'cover.jpg', { type: 'image/jpeg' }))).toBe('image/png');
  });
  it('a JPEG named .png is image/jpeg', async () => {
    expect(await contentTypeFromBytes(new File([JPEG], 'logo.png', { type: 'image/png' }))).toBe('image/jpeg');
  });
  it('a video is recognised by its bytes too', async () => {
    expect(await contentTypeFromBytes(new File([MP4], 'clip.bin', { type: '' }))).toBe('video/mp4');
  });
  it('unknown bytes fall back to the name, then to octet-stream (the server decides)', async () => {
    expect(await contentTypeFromBytes(new File([new Uint8Array([1, 2, 3])], 'doc.pdf', { type: 'application/pdf' }))).toBe('application/pdf');
    expect(await contentTypeFromBytes(new File([new Uint8Array([1, 2, 3])], 'x', { type: '' }))).toBe('application/octet-stream');
  });
});
