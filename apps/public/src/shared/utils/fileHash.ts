/**
 * Content hash of a picked file, used to catch the same photo being added
 * twice (as a duplicate cover, or as both the logo and a cover) before it
 * ever uploads — the resulting public URL differs per upload even for
 * identical bytes, so the check has to run on the file itself, client-side,
 * before the request goes out.
 */
export async function fileContentHash(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  const digest = await crypto.subtle.digest('SHA-256', buffer);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * True when `hash` matches the currently-set logo or any already-added
 * cover photo — the actual gate `BusinessApplicationView`/
 * `SalonVerificationView` call before ever uploading a picked file.
 * Exported (and tested) on its own: mounting the real `FileUpload`
 * component to drive this through the DOM is the kind of heavy render
 * this codebase already avoids doubling up in one test file (see
 * BusinessApplicationView.submit.test.tsx's own note on that).
 */
export function isDuplicateImageHash(
  hash: string,
  tracked: { logoHash: string | null; coverHashes: Iterable<string> },
): boolean {
  return hash === tracked.logoHash || Array.from(tracked.coverHashes).includes(hash);
}

/**
 * General form of {@link isDuplicateImageHash} for a flat list of
 * equivalent images with no separate "logo" slot to special-case — e.g.
 * listing photos, where every image plays the same role. Used the same
 * way: check before uploading a picked file, reserve its hash once
 * accepted, and drop the reservation when that image is later removed.
 */
export function hasHashCollision(hash: string, hashes: Iterable<string>): boolean {
  return Array.from(hashes).includes(hash);
}
