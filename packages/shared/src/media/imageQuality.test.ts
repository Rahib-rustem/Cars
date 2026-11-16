import { describe, expect, it } from 'vitest';
import { looksLikeScreenshot } from './imageQuality';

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
