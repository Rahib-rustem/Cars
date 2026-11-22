/** Client-side image quality heuristics — aligned with MediaImageQualityProbe. */

const ANALYSIS_MAX_EDGE = 320;
const MIN_SHARPNESS = 55;
const BORDER_FRAC = 0.045;

export type ImageQualityIssue = 'blur' | 'framed' | 'screenshot';

interface RegionStats {
  mean: number;
  variance: number;
}

function regionStats(gray: Float64Array, w: number, h: number, x0: number, y0: number, rw: number, rh: number): RegionStats {
  const x1 = Math.max(0, Math.min(w, x0));
  const y1 = Math.max(0, Math.min(h, y0));
  const x2 = Math.max(0, Math.min(w, x1 + rw));
  const y2 = Math.max(0, Math.min(h, y1 + rh));
  let sum = 0;
  let sumSq = 0;
  let n = 0;
  for (let y = y1; y < y2; y++) {
    const row = y * w;
    for (let x = x1; x < x2; x++) {
      const v = gray[row + x];
      sum += v;
      sumSq += v * v;
      n++;
    }
  }
  if (n === 0) return { mean: 0, variance: 0 };
  const mean = sum / n;
  return { mean, variance: sumSq / n - mean * mean };
}

function laplacianVariance(gray: Float64Array, w: number, h: number): number {
  if (w < 3 || h < 3) return 0;
  let sum = 0;
  let sumSq = 0;
  let n = 0;
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      const lap =
        gray[i - w] + gray[i + w] + gray[i - 1] + gray[i + 1] - 4 * gray[i];
      sum += lap;
      sumSq += lap * lap;
      n++;
    }
  }
  if (n === 0) return 0;
  const mean = sum / n;
  return sumSq / n - mean * mean;
}

function hasHeavyFrame(gray: Float64Array, w: number, h: number): boolean {
  const border = Math.max(2, Math.round(Math.min(w, h) * BORDER_FRAC));
  if (border * 2 >= Math.min(w, h)) return false;

  const top = regionStats(gray, w, h, 0, 0, w, border);
  const bottom = regionStats(gray, w, h, 0, h - border, w, border);
  const left = regionStats(gray, w, h, 0, 0, border, h);
  const right = regionStats(gray, w, h, w - border, 0, border, h);
  const center = regionStats(gray, w, h, border, border, w - 2 * border, h - 2 * border);

  const bordersFlat =
    top.variance < 180 &&
    bottom.variance < 180 &&
    left.variance < 180 &&
    right.variance < 180;
  if (!bordersFlat) return false;

  const borderMean = (top.mean + bottom.mean + left.mean + right.mean) / 4;
  return Math.abs(borderMean - center.mean) >= 45 && center.variance > 200;
}

/** Share of a region's pixels within ±4 of its median. A screen's bar is one solid colour (≥ 0.89
 * measured, even with a watermark or status-bar text in it); a white showroom wall, ceiling or
 * floor is shaded and stays well below (0.43–0.67 on real salon photos). */
function flatShare(gray: Float64Array, w: number, h: number, x0: number, y0: number, rw: number, rh: number): number {
  const values: number[] = [];
  for (let y = Math.max(0, y0); y < Math.min(h, y0 + rh); y++) {
    for (let x = Math.max(0, x0); x < Math.min(w, x0 + rw); x++) values.push(gray[y * w + x]);
  }
  if (values.length === 0) return 0;
  values.sort((a, b) => a - b);
  const median = values[values.length >> 1];
  return values.filter((v) => Math.abs(v - median) <= 4).length / values.length;
}

const BAR_FLAT_SHARE = 0.85;

export function looksLikeScreenshot(gray: Float64Array, w: number, h: number): boolean {
  const bar = Math.max(3, Math.round(Math.min(w, h) * 0.08));
  if (bar * 2 >= Math.min(w, h)) return false;

  const top = regionStats(gray, w, h, 0, 0, w, bar);
  const bottom = regionStats(gray, w, h, 0, h - bar, w, bar);
  const mid = regionStats(gray, w, h, 0, bar, w, h - 2 * bar);
  const letterbox =
    top.variance < 120 &&
    bottom.variance < 120 &&
    Math.abs(top.mean - bottom.mean) < 25 &&
    Math.abs((top.mean + bottom.mean) / 2 - mid.mean) >= 40 &&
    mid.variance > 250 &&
    flatShare(gray, w, h, 0, 0, w, bar) >= BAR_FLAT_SHARE &&
    flatShare(gray, w, h, 0, h - bar, w, bar) >= BAR_FLAT_SHARE;

  const left = regionStats(gray, w, h, 0, 0, bar, h);
  const right = regionStats(gray, w, h, w - bar, 0, bar, h);
  const midV = regionStats(gray, w, h, bar, 0, w - 2 * bar, h);
  const pillarbox =
    left.variance < 120 &&
    right.variance < 120 &&
    Math.abs(left.mean - right.mean) < 25 &&
    Math.abs((left.mean + right.mean) / 2 - midV.mean) >= 40 &&
    midV.variance > 250 &&
    // before 2026-11-16 low variance alone counted: white showroom walls at both sides of a car
    // read as pillarbox bars and real salon photos were refused as screenshots
    flatShare(gray, w, h, 0, 0, bar, h) >= BAR_FLAT_SHARE &&
    flatShare(gray, w, h, w - bar, 0, bar, h) >= BAR_FLAT_SHARE;

  return letterbox || pillarbox;
}

/** Screen pixels (2026-11-22): a camera adds sensor noise to every pixel, a screen draws bars and
 * backgrounds as exactly one colour. Pixel rows + columns that are one colour edge to edge, as shares
 * of height and width, summed: real screenshots ≥ 0.36, real photos ≤ 0.25 (docs/flows/media/FLOW.md
 * «Screenshot check»). Same rule and threshold as MediaImageQualityProbe.SCREEN_LINE_SHARE. */
export const SCREEN_LINE_SHARE = 0.33;
/** Screen-pixel analysis samples (never smooths) the image down to this long edge. */
const SCREEN_ANALYSIS_MAX_EDGE = 2048;

function uniformLine(rgba: Uint8ClampedArray, start: number, step: number, n: number): boolean {
  let rl = 255, rh = 0, gl = 255, gh = 0, bl = 255, bh = 0;
  for (let i = 0; i < n; i++) {
    const p = (start + i * step) * 4;
    const r = rgba[p], g = rgba[p + 1], b = rgba[p + 2];
    if (r < rl) rl = r; if (r > rh) rh = r;
    if (g < gl) gl = g; if (g > gh) gh = g;
    if (b < bl) bl = b; if (b > bh) bh = b;
    if (rh - rl > 6 || gh - gl > 6 || bh - bl > 6) return false;
  }
  return true;
}

/** Rows/height + columns/width whose every pixel is within a range of 6 on each channel. */
export function uniformLineShare(rgba: Uint8ClampedArray, w: number, h: number): number {
  let rows = 0;
  for (let y = 0; y < h; y++) if (uniformLine(rgba, y * w, 1, w)) rows++;
  let cols = 0;
  for (let x = 0; x < w; x++) if (uniformLine(rgba, x, w, h)) cols++;
  return rows / h + cols / w;
}

/** Nearest-neighbour sample of the bitmap: every kept pixel is a real one, so sensor noise survives. */
function hasScreenPixels(bitmap: ImageBitmap): boolean {
  const scale = Math.min(1, SCREEN_ANALYSIS_MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  const w = Math.max(8, Math.floor(bitmap.width * scale));
  const h = Math.max(8, Math.floor(bitmap.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return false;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(bitmap, 0, 0, w, h);
  return uniformLineShare(ctx.getImageData(0, 0, w, h).data, w, h) >= SCREEN_LINE_SHARE;
}

/** Returns a quality issue code, or null when the image looks acceptable. */
export function inspectImageQuality(bitmap: ImageBitmap): ImageQualityIssue | null {
  if (typeof document === 'undefined') return null;

  const scale = Math.min(1, ANALYSIS_MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  const w = Math.max(8, Math.round(bitmap.width * scale));
  const h = Math.max(8, Math.round(bitmap.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  ctx.drawImage(bitmap, 0, 0, w, h);
  const { data } = ctx.getImageData(0, 0, w, h);

  const gray = new Float64Array(w * h);
  for (let i = 0, p = 0; i < gray.length; i++, p += 4) {
    gray[i] = (data[p] * 30 + data[p + 1] * 59 + data[p + 2] * 11) / 100;
  }

  if (laplacianVariance(gray, w, h) < MIN_SHARPNESS) return 'blur';
  if (hasHeavyFrame(gray, w, h)) return 'framed';
  if (looksLikeScreenshot(gray, w, h) || hasScreenPixels(bitmap)) return 'screenshot';
  return null;
}
