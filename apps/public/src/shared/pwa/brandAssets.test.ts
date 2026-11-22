// @vitest-environment node
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/shared/i18n/getServerT', () => ({ getServerT: async () => (key: string) => key }));
import manifest from '@/app/manifest';

// The icon / logo / share-image spec (docs/SEO.md «Brand icons»), checked on the real files that
// scripts/brand/generate-brand-assets.cjs wrote.
const pub = path.resolve(__dirname, '../../../public');
const meta = (f: string) => sharp(path.join(pub, f)).metadata();

describe('brand assets', () => {
  it.each([
    ['favicon-48x48.png', 48], ['favicon-96x96.png', 96], ['favicon-192x192.png', 192], ['favicon-512x512.png', 512],
    ['icons/maskable-192x192.png', 192], ['icons/maskable-512x512.png', 512], ['logo-512x512.png', 512],
  ])('%s is %i×%i', async (f, n) => {
    const m = await meta(f);
    expect([m.width, m.height]).toEqual([n, n]);
  });

  it('apple-touch-icon is 180×180 and opaque', async () => {
    const m = await meta('apple-touch-icon.png');
    expect([m.width, m.height]).toEqual([180, 180]);
    expect(m.hasAlpha).toBe(false);
  });

  it('favicon.ico holds exactly 16, 32 and 48', () => {
    const d = fs.readFileSync(path.join(pub, 'favicon.ico'));
    const n = d.readUInt16LE(4);
    expect(Array.from({ length: n }, (_, i) => d[6 + 16 * i])).toEqual([16, 32, 48]);
  });

  it('favicon.svg is a square vector with no live text', () => {
    const fav = fs.readFileSync(path.join(pub, 'favicon.svg'), 'utf8');
    expect(fav).toContain('viewBox="0 0 512 512"');
    expect(fav).not.toMatch(/<text|font-family/);
  });

  it.each([[16, 2], [32, 8]])('the road between the A legs still shows at %i px in a tab', async (n, min) => {
    // user, 2026-11-22: «A iconun ortasında yol xətləri görünmür» — the fine dashes fell below a pixel
    const { data } = await sharp(path.join(pub, 'favicon.svg'), { density: 300 }).resize(n, n).raw()
      .toBuffer({ resolveWithObject: true });
    let white = 0;
    for (let i = 0; i < data.length; i += 4) if (data[i] > 180 && data[i + 1] > 180 && data[i + 2] > 180) white++;
    expect(white).toBeGreaterThanOrEqual(min);
  });

  it('the logo is the header wordmark, not the favicon A: no generated logo.svg', () => {
    // user, 2026-11-17: the A is the favicon only — the logo is the header's «Avtoline» text logo
    expect(fs.existsSync(path.join(pub, 'logo.svg'))).toBe(false);
    expect(fs.existsSync(path.join(pub, 'logo-dark.svg'))).toBe(false);
    expect(fs.existsSync(path.join(pub, 'brand/avtoline-wordmark.png'))).toBe(true);
  });

  it('the square logo and the share image sit on white, like the header', async () => {
    for (const f of ['logo-512x512.png', 'og-default.jpg']) {
      const { data } = await sharp(path.join(pub, f)).extract({ left: 0, top: 0, width: 4, height: 4 }).raw().toBuffer({ resolveWithObject: true });
      expect([data[0], data[1], data[2]]).toEqual([255, 255, 255]);
    }
  });

  it('the share image is 1200×630 and under 300 KB', async () => {
    const m = await meta('og-default.jpg');
    expect([m.width, m.height]).toEqual([1200, 630]);
    expect(fs.statSync(path.join(pub, 'og-default.jpg')).size).toBeLessThan(300 * 1024);
  });
});

describe('web app manifest', () => {
  it('is installable: id, scope, standalone, 192 + 512 icons for any and maskable, all on disk', async () => {
    const m = await manifest();
    expect(m).toMatchObject({ id: '/', start_url: '/', scope: '/', display: 'standalone' });
    for (const purpose of ['any', 'maskable']) {
      const sizes = (m.icons ?? []).filter((i) => i.purpose === purpose).map((i) => i.sizes);
      expect(sizes).toEqual(expect.arrayContaining(['192x192', '512x512']));
    }
    for (const icon of m.icons ?? []) expect(fs.existsSync(path.join(pub, icon.src))).toBe(true);
    for (const s of m.shortcuts ?? []) expect(s.url.startsWith('/')).toBe(true);
  });
});
