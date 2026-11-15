/** Magic-byte sniffers — aligned with backend MediaMagicBytes. */

const VIDEO_FTYP_BRANDS = new Set([
  'isom',
  'iso2',
  'iso3',
  'iso4',
  'iso5',
  'iso6',
  'mp41',
  'mp42',
  'avc1',
  'M4V ',
  'M4VH',
  'M4VP',
  'qt  ',
  'dash',
  'mmp4',
  'MSNV',
  'NDAS',
  'ndas',
  'F4V ',
  'f4v ',
]);

const REJECTED_FTYP_BRANDS = new Set([
  'heic',
  'heif',
  'heix',
  'hevc',
  'hevx',
  'mif1',
  'msf1',
  'miaf',
  'M4A ',
  'M4B ',
  'M4P ',
]);

function brandAt(bytes: Uint8Array, offset: number): string {
  if (bytes.length < offset + 4) return '';
  return String.fromCharCode(bytes[offset], bytes[offset + 1], bytes[offset + 2], bytes[offset + 3]);
}

export function sniffImageContentType(bytes: Uint8Array): string {
  if (
    bytes.length >= 3 &&
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff
  ) {
    return 'image/jpeg';
  }
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  ) {
    return 'image/png';
  }
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return 'image/webp';
  }
  return '';
}

export function sniffVideoContentType(bytes: Uint8Array): string {
  if (
    bytes.length < 12 ||
    bytes[4] !== 0x66 ||
    bytes[5] !== 0x74 ||
    bytes[6] !== 0x79 ||
    bytes[7] !== 0x70
  ) {
    return '';
  }

  const major = brandAt(bytes, 8);
  if (!major || REJECTED_FTYP_BRANDS.has(major)) {
    return '';
  }
  if (major === 'qt  ') {
    return 'video/quicktime';
  }
  if (VIDEO_FTYP_BRANDS.has(major)) {
    return 'video/mp4';
  }

  // Compatible brands start at offset 16 (after minor_version).
  for (let i = 16; i + 4 <= Math.min(bytes.length, 64); i += 4) {
    const brand = brandAt(bytes, i);
    if (REJECTED_FTYP_BRANDS.has(brand)) {
      return '';
    }
    if (brand === 'qt  ') {
      return 'video/quicktime';
    }
    if (VIDEO_FTYP_BRANDS.has(brand)) {
      return 'video/mp4';
    }
  }

  return '';
}

export async function readFileHeader(file: File, length = 64): Promise<Uint8Array> {
  const head = file.slice(0, length);
  if (typeof head.arrayBuffer === 'function') return new Uint8Array(await head.arrayBuffer());
  // older engines (and jsdom) have no Blob#arrayBuffer — FileReader reads the same bytes
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(new Uint8Array(reader.result as ArrayBuffer));
    reader.onerror = () => reject(reader.error);
    reader.readAsArrayBuffer(head);
  });
}

/**
 * The upload type of a file, read from its bytes — never from its name. A browser sets `file.type`
 * from the extension, so a PNG saved as `.jpg` arrives as image/jpeg. Server (S4) and mobile
 * (MEDIA-MOB-032) already decide by bytes; before 2026-11-15 web refused such a file
 * ("Dəstəklənməyən fayl formatı") or declared the wrong type. Falls back to `file.type` for a
 * format these sniffers do not know (the server then decides).
 */
export async function contentTypeFromBytes(file: File): Promise<string> {
  const header = await readFileHeader(file, 64);
  return sniffImageContentType(header) || sniffVideoContentType(header) || file.type || 'application/octet-stream';
}
