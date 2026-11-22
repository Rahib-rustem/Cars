import { describe, expect, it } from 'vitest';
import { looksLikeScreenshot, SCREEN_LINE_SHARE, uniformLineShare } from './imageQuality';

// 320×240 — the size the check analyses. Content is busy; the bars differ per case.
const W = 320;
const H = 240;
const BAR = Math.round(Math.min(W, H) * 0.08);

/** Deterministic noise in [-1, 1]. */
const noise = (x: number, y: number) => Math.sin(x * 12.9898 + y * 78.233) * 43758.5453 % 1;

function image(edge: (x: number, y: number) => number, edges: 'sides' | 'topBottom'): Float64Array {
  const gray = new Float64Array(W * H);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const inBar = edges === 'sides' ? x < BAR || x >= W - BAR : y < BAR || y >= H - BAR;
      gray[y * W + x] = inBar ? edge(x, y) : ((x >> 2) + (y >> 2)) % 2 === 0 ? 40 : 200;
    }
  }
  return gray;
}

describe('screenshot check — a screen bar is one solid colour, a showroom wall is not (2026-11-16)', () => {
  it('solid dark bars at both sides (a phone screenshot of a landscape photo) → screenshot', () => {
    expect(looksLikeScreenshot(image((x, y) => 18 + 2 * noise(x, y), 'sides'), W, H)).toBe(true);
  });

  it('solid black bars on top and bottom (a paused video) → screenshot', () => {
    expect(looksLikeScreenshot(image((x, y) => 2 * Math.abs(noise(x, y)), 'topBottom'), W, H)).toBe(true);
  });

  it('white walls at both sides, shaded and grainy like a real salon photo → not a screenshot', () => {
    // low variance (≈ 50) like the refused Salam Avto photos, but far from one solid colour
    const wall = (x: number, y: number) => 215 + 8 * Math.sin(y / 30) + 6 * noise(x, y);
    expect(looksLikeScreenshot(image(wall, 'sides'), W, H)).toBe(false);
  });

  it('a white ceiling and floor with a soft gradient → not a screenshot', () => {
    const shaded = (x: number, y: number) => 210 + 10 * Math.cos(x / 40) + 5 * noise(x, y);
    expect(looksLikeScreenshot(image(shaded, 'topBottom'), W, H)).toBe(false);
  });
});

describe('screen pixels — one-colour lines edge to edge (2026-11-22)', () => {
  const rgba = (w: number, h: number, px: (x: number, y: number) => number) => {
    const out = new Uint8ClampedArray(w * h * 4);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const v = px(x, y), p = (y * w + x) * 4;
      out[p] = v; out[p + 1] = v; out[p + 2] = v; out[p + 3] = 255;
    }
    return out;
  };
  const grain = (x: number, y: number) => 120 + Math.round(15 * noise(x, y));

  it('a phone screen: one-colour bars with a status bar, the photo in the middle → over the threshold', () => {
    // 390×844 like the real screenshots; the status bar's text breaks only its own rows
    const statusText = (x: number, y: number) => y > 20 && y < 30 && x % 9 < 4;
    const phone = (x: number, y: number) => (y >= 275 && y < 568 ? grain(x, y) : statusText(x, y) ? 255 : 0);
    expect(uniformLineShare(rgba(390, 844, phone), 390, 844)).toBeGreaterThanOrEqual(SCREEN_LINE_SHARE);
  });

  it('a photo whose sky is clipped white over a quarter of it → under the threshold', () => {
    const sky = (x: number, y: number) => (y < 192 ? 255 : grain(x, y));
    expect(uniformLineShare(rgba(1024, 768, sky), 1024, 768)).toBeLessThan(SCREEN_LINE_SHARE);
  });

  it('sensor grain everywhere → no one-colour line at all', () => {
    expect(uniformLineShare(rgba(200, 100, grain), 200, 100)).toBe(0);
  });

  it('one colour everywhere → every row and every column', () => {
    expect(uniformLineShare(rgba(50, 40, () => 0), 50, 40)).toBe(2);
  });
});
