/**
 * Downscales + re-encodes a photo client-side before it reaches validateListingImageFile or
 * the upload step. Two separate real-world problems this addresses:
 *  1. A modern phone photo (or a photo saved off an external site at full resolution) can land
 *     above maxImageBytes even though it's a perfectly normal, in-focus shot — re-encoding it
 *     smaller lets it pass the existing size rule instead of bouncing the user with a rejection.
 *  2. At scale, thousands of untouched full-resolution uploads add up in storage + bandwidth
 *     for every context that shows the photo (search grid thumbnails included, today — there's
 *     no separate thumbnail pipeline yet). Re-encoding every oversized-for-web photo to WebP at
 *     a sane cap keeps that cost down without a visible quality difference — large classifieds
 *     do the same thing (serve resized variants via a fixed-size URL convention).
 * Never changes the actual validation rules (dimensions/blur/frame/etc. still run on whatever
 * comes out of this), and never replaces the original with a *bigger* "optimized" version.
 *
 * Target long edge (1024px) follows the same display-sized approach used by large classifieds:
 * sharp enough for the gallery (including dense screens), while typical car photos stay near
 * 100–250KB instead of retaining multi-megabyte camera originals.
 */
export interface ResizeImageOptions {
  maxBytes: number;
  /** Longest edge to target — comfortably under maxImageEdgePx; this is about trimming
   * resolution nobody needs at typical viewing sizes, not hitting the dimension ceiling. */
  targetLongEdgePx?: number;
  quality?: number;
  targetBytes?: number;
}

const DEFAULT_TARGET_LONG_EDGE_PX = 1024;
const DEFAULT_QUALITY = 0.76;
const DEFAULT_TARGET_BYTES = 250 * 1024;
const ADAPTIVE_QUALITIES = [0.76, 0.72, 0.68, 0.64, 0.6];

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
      const targetBytes = Math.min(opts.targetBytes ?? DEFAULT_TARGET_BYTES, opts.maxBytes);
      // Keep one predictable final format across browsers and the backend watermark pass.
      // At 960px/78%, car photos typically land around 100–250KB while remaining sharp.
      let optimized: Blob | null = null;
      const qualities = opts.quality == null ? ADAPTIVE_QUALITIES : [quality];
      for (const candidateQuality of qualities) {
        optimized = await canvasToBlob(canvas, 'image/jpeg', candidateQuality);
        if (!optimized || optimized.size <= targetBytes) break;
      }
      if (!optimized) return file;
      // Never trade a smaller original for a bigger "optimized" one (can happen for an
      // already-well-compressed small source image).
      if (optimized.size >= file.size) return file;

      const name = file.name.replace(/\.\w+$/, '') + '.jpg';
      return new File([optimized], name, { type: 'image/jpeg', lastModified: Date.now() });
    } finally {
      bitmap.close();
    }
  } catch {
    // Any decode/canvas failure — fall back to the original file, existing validation handles it.
    return file;
  }
}
