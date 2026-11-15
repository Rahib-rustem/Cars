import { readFileHeader, sniffImageContentType } from './sniffMedia';

export const COVER_MEDIA = {
  minWidth: 1010,
  minHeight: 323,
  recommendedWidth: 2020,
  recommendedHeight: 646,
  maxBytes: 10 * 1024 * 1024,
  maxEdge: 10000,
  maxPixels: 40000000,
  /** 2020:646 — the measured source cover; ± ratioTolerance (same as the server's DealerImageStandard). */
  ratio: 2020 / 646,
  ratioTolerance: 0.05,
} as const;
/** Dealer logo — same numbers as the server (ListingMediaLimits.MIN_LOGO_EDGE_PX, MAX_IMAGE_*); the
 * stored copy is a 352×352 JPEG made by the server (DealerImageStandard), never in the browser. */
export const LOGO_MEDIA = {
  minEdge: 120,
  maxBytes: 10 * 1024 * 1024,
  maxEdge: 10000,
  maxPixels: 40000000,
} as const;

/** A logo or cover refused before upload; {@link key} is the message to show. */
export class DealerImageValidationError extends Error {
  constructor(
    public key:
      | 'error.media.cover_dimensions'
      | 'error.media.logo_dimensions'
      | 'error.media.cover_ratio'
      | 'error.media.image_too_large'
      | 'error.media.decode_failed'
      | 'error.media.unsupported_type'
  ) {
    super(key);
  }
}
/** Size and type without opening the file, then one decode (cheap checks first — MEDIA-RULE-014). */
async function openDealerImage(file: File, maxBytes: number): Promise<ImageBitmap> {
  if (!file.size) throw new DealerImageValidationError('error.media.decode_failed');
  if (file.size > maxBytes) throw new DealerImageValidationError('error.media.image_too_large');
  // the type is the bytes', not the name's: a PNG saved as .jpg is a PNG (S4, MEDIA-MOB-032)
  const type = sniffImageContentType(await readFileHeader(file, 16));
  if (!type) throw new DealerImageValidationError('error.media.unsupported_type');
  try {
    return await createImageBitmap(file);
  } catch {
    throw new DealerImageValidationError('error.media.decode_failed');
  }
}

export async function validateLogoFile(file: File): Promise<void> {
  const image = await openDealerImage(file, LOGO_MEDIA.maxBytes);
  try {
    if (
      Math.min(image.width, image.height) < LOGO_MEDIA.minEdge ||
      Math.max(image.width, image.height) > LOGO_MEDIA.maxEdge ||
      image.width * image.height > LOGO_MEDIA.maxPixels
    )
      throw new DealerImageValidationError('error.media.logo_dimensions');
  } finally {
    image.close();
  }
}

export async function validateCoverFile(file: File): Promise<void> {
  const image = await openDealerImage(file, COVER_MEDIA.maxBytes);
  try {
    if (
      image.width < COVER_MEDIA.minWidth ||
      image.height < COVER_MEDIA.minHeight ||
      image.width > COVER_MEDIA.maxEdge ||
      image.height > COVER_MEDIA.maxEdge ||
      image.width * image.height > COVER_MEDIA.maxPixels
    )
      throw new DealerImageValidationError('error.media.cover_dimensions');
    const ratio = image.width / image.height;
    if (Math.abs(ratio - COVER_MEDIA.ratio) > COVER_MEDIA.ratio * COVER_MEDIA.ratioTolerance)
      throw new DealerImageValidationError('error.media.cover_ratio');
  } finally {
    image.close();
  }
}

/** The check for the given dealer image kind — one entry point for web and admin forms. */
export function validateDealerImageFile(file: File, kind: 'LOGO' | 'COVER'): Promise<void> {
  return kind === 'LOGO' ? validateLogoFile(file) : validateCoverFile(file);
}
