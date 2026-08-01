/**
 * Center-crops an already-validated image file to a target aspect ratio (no user interaction —
 * silent, automatic). Solves inconsistent listing-card framing at the source: every uploaded
 * photo ends up the same shape as the card it will render in (see CarCard's 3:2 box), so the
 * card never has to guess how to crop a mismatched photo.
 *
 * Runs AFTER validateListingImageFile, not before — validation's minImageEdgePx check should
 * see the original dimensions, since a photo can be legitimately valid pre-crop and still end
 * up with a shorter edge post-crop (e.g. a near-square photo cropped to 3:2). The result isn't
 * re-validated; it's a pure geometric transform of already-accepted content.
 */
export async function cropImageFileToAspectRatio(
  file: File,
  targetRatio: number,
  quality = 0.92,
): Promise<File> {
  const bitmap = await createImageBitmap(file);
  try {
    const sourceRatio = bitmap.width / bitmap.height;
    let cropWidth = bitmap.width;
    let cropHeight = bitmap.height;

    if (sourceRatio > targetRatio) {
      // Wider than target — crop the sides.
      cropWidth = Math.round(bitmap.height * targetRatio);
    } else if (sourceRatio < targetRatio) {
      // Taller than target — crop top/bottom.
      cropHeight = Math.round(bitmap.width / targetRatio);
    } else {
      // Already the target ratio — nothing to do, avoid a pointless re-encode.
      return file;
    }

    const sx = Math.round((bitmap.width - cropWidth) / 2);
    const sy = Math.round((bitmap.height - cropHeight) / 2);

    const canvas = document.createElement('canvas');
    canvas.width = cropWidth;
    canvas.height = cropHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;

    ctx.drawImage(bitmap, sx, sy, cropWidth, cropHeight, 0, 0, cropWidth, cropHeight);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', quality),
    );
    if (!blob) return file;

    const name = file.name.replace(/\.[a-zA-Z0-9]+$/, '') + '.jpg';
    return new File([blob], name, { type: 'image/jpeg', lastModified: Date.now() });
  } catch {
    // Any failure (decode error, canvas unsupported, etc.) — fall back to the original file
    // rather than blocking the upload over a cosmetic improvement.
    return file;
  } finally {
    bitmap.close();
  }
}
