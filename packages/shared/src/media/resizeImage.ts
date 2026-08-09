/**
 * Downscales + re-encodes a photo client-side before it reaches validateListingImageFile or
 * the upload step. Two separate real-world problems this addresses:
 *  1. A modern phone photo (or a photo saved off turbo.az at full resolution) can land above
 *     maxImageBytes even though it's a perfectly normal, in-focus shot — re-encoding it smaller
 *     lets it pass the existing size rule instead of bouncing the user with a rejection.
 *  2. At scale, thousands of untouched full-resolution uploads add up in storage + bandwidth
 *     for every context that shows the photo (search grid thumbnails included, today — there's
 *     no separate thumbnail pipeline yet). Re-encoding every oversized-for-web photo to WebP at
 *     a sane cap keeps that cost down without a visible quality difference — turbo.az does the
 *     same thing (serves resized variants, e.g. the `f352x352` URL convention).
 * Never changes the actual validation rules (dimensions/blur/frame/etc. still run on whatever
 * comes out of this), and never replaces the original with a *bigger* "optimized" version.
 *
 * Target long edge (1280px) was picked by measuring turbo.az's own real gallery photos
 * directly (2026-08-09) — their "full" detail-page images are consistently 1024px long edge,
 * ~110-230KB. 1280px gives a little more headroom for retina zoom while staying in the same
 * ballpark, instead of the much larger resolution this shipped with initially.
 */
export interface ResizeImageOptions {
  maxBytes: number;
  /** Longest edge to target — comfortably under maxImageEdgePx; this is about trimming
   * resolution nobody needs at typical viewing sizes, not hitting the dimension ceiling. */
  targetLongEdgePx?: number;
  quality?: number;
}

const DEFAULT_TARGET_LONG_EDGE_PX = 1280;
const DEFAULT_QUALITY = 0.82;

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

export async function resizeImageIfNeeded(file: File, opts: ResizeImageOptions): Promise<File> {
  if (typeof createImageBitmap !== 'function' || typeof document === 'undefined') return file;

  try {
    const bitmap = await createImageBitmap(file);
    try {
      const longEdge = Math.max(bitmap.width, bitmap.height);
      const targetLongEdge = Math.min(longEdge, opts.targetLongEdgePx ?? DEFAULT_TARGET_LONG_EDGE_PX);

      // Already within the resolution cap and comfortably small — nothing to gain.
      if (longEdge <= targetLongEdge && file.size <= opts.maxBytes / 2) {
        return file;
      }

      const scale = targetLongEdge / longEdge;
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) return file;
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

      const quality = opts.quality ?? DEFAULT_QUALITY;
      // Some browsers silently fall back to PNG from canvas.toBlob when a type isn't
      // supported (Safari < 16 for WebP encoding) — check the returned type, don't trust the
      // request, and fall back to JPEG (universally supported) when that happens.
      const webpBlob = await canvasToBlob(canvas, 'image/webp', quality);
      const optimized =
        webpBlob && webpBlob.type === 'image/webp' ? webpBlob : await canvasToBlob(canvas, 'image/jpeg', quality);
      if (!optimized) return file;
      // Never trade a smaller original for a bigger "optimized" one (can happen for an
      // already-well-compressed small source image).
      if (optimized.size >= file.size) return file;

      const ext = optimized.type === 'image/webp' ? '.webp' : '.jpg';
      const name = file.name.replace(/\.\w+$/, '') + ext;
      return new File([optimized], name, { type: optimized.type, lastModified: Date.now() });
    } finally {
      bitmap.close();
    }
  } catch {
    // Any decode/canvas failure — fall back to the original file, existing validation handles it.
    return file;
  }
}
