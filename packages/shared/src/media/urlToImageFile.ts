import { LISTING_MEDIA } from './constants';
import { validateImageFile } from './validateMediaFile';

const EXT_BY_MIME: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

function guessExt(url: string, mime: string): string {
  if (EXT_BY_MIME[mime]) return EXT_BY_MIME[mime];
  const path = url.split('?')[0] ?? url;
  const match = path.match(/\.([a-zA-Z0-9]{3,4})$/);
  if (match) return match[1].toLowerCase();
  return 'jpg';
}

/**
 * Download a remote image URL as a File (for the same upload path as local picks).
 * Throws on network/CORS/non-image failures — callers may fall back to server-side import.
 */
export async function urlToImageFile(sourceUrl: string): Promise<File> {
  const parsed = new URL(sourceUrl);
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('invalid url');
  }

  const res = await fetch(sourceUrl, { mode: 'cors', credentials: 'omit' });
  if (!res.ok) throw new Error(`fetch failed (${res.status})`);

  const blob = await res.blob();
  let type = blob.type;
  if (!type || type === 'application/octet-stream') {
    const ext = guessExt(sourceUrl, '');
    type =
      ext === 'png'
        ? 'image/png'
        : ext === 'webp'
          ? 'image/webp'
          : ext === 'gif'
            ? 'image/gif'
            : 'image/jpeg';
  }

  const file = new File([blob], `from-url.${guessExt(sourceUrl, type)}`, { type });
  const check = validateImageFile(file);
  if (!check.ok) {
    // Allow common image types even if listing media list is stricter for ads
    if (!type.startsWith('image/')) throw new Error('not an image');
    if (file.size > LISTING_MEDIA.maxImageBytes) throw new Error('image too large');
  }
  return file;
}
