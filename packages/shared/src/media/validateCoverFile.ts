import { readFileHeader, sniffImageContentType } from './sniffMedia';

export const COVER_MEDIA = {
  minWidth: 1010,
  minHeight: 323,
  recommendedWidth: 2020,
  recommendedHeight: 646,
  maxBytes: 10 * 1024 * 1024,
  maxEdge: 10000,
  maxPixels: 40000000,
} as const;
export class CoverValidationError extends Error {
  constructor(
    public key:
      | 'error.media.cover_dimensions'
      | 'error.media.image_too_large'
      | 'error.media.decode_failed'
      | 'error.media.unsupported_type'
  ) {
    super(key);
  }
}
export async function validateCoverFile(file: File): Promise<void> {
  if (!file.size) throw new CoverValidationError('error.media.decode_failed');
  if (file.size > COVER_MEDIA.maxBytes)
    throw new CoverValidationError('error.media.image_too_large');
  const type = sniffImageContentType(await readFileHeader(file, 16));
  if (!type || (file.type && type !== file.type))
    throw new CoverValidationError('error.media.unsupported_type');
  let image: ImageBitmap;
  try {
    image = await createImageBitmap(file);
  } catch {
    throw new CoverValidationError('error.media.decode_failed');
  }
  try {
    if (
      image.width < COVER_MEDIA.minWidth ||
      image.height < COVER_MEDIA.minHeight ||
      image.width > COVER_MEDIA.maxEdge ||
      image.height > COVER_MEDIA.maxEdge ||
      image.width * image.height > COVER_MEDIA.maxPixels
    )
      throw new CoverValidationError('error.media.cover_dimensions');
  } finally {
    image.close();
  }
}
