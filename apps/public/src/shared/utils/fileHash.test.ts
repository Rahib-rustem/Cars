import { describe, expect, it } from 'vitest';
import { fileContentHash, isDuplicateImageHash } from './fileHash';

describe('fileContentHash', () => {
  it('returns the same hash for two files with identical content', async () => {
    const a = new File(['same bytes'], 'a.jpg', { type: 'image/jpeg' });
    const b = new File(['same bytes'], 'a-different-name.jpg', { type: 'image/jpeg' });

    expect(await fileContentHash(a)).toBe(await fileContentHash(b));
  });

  it('returns different hashes for files with different content', async () => {
    const a = new File(['content one'], 'a.jpg', { type: 'image/jpeg' });
    const b = new File(['content two'], 'a.jpg', { type: 'image/jpeg' });

    expect(await fileContentHash(a)).not.toBe(await fileContentHash(b));
  });

  it('ignores the filename — only the bytes matter', async () => {
    const a = new File(['identical'], 'logo.png', { type: 'image/png' });
    const b = new File(['identical'], 'cover.png', { type: 'image/png' });

    expect(await fileContentHash(a)).toBe(await fileContentHash(b));
  });
});

describe('isDuplicateImageHash', () => {
  it('flags a hash matching the current logo', () => {
    expect(isDuplicateImageHash('abc', { logoHash: 'abc', coverHashes: [] })).toBe(true);
  });

  it('flags a hash matching any already-added cover photo', () => {
    expect(
      isDuplicateImageHash('abc', { logoHash: null, coverHashes: ['xyz', 'abc'] }),
    ).toBe(true);
  });

  it('does not flag a genuinely new image', () => {
    expect(
      isDuplicateImageHash('new-hash', { logoHash: 'abc', coverHashes: ['xyz'] }),
    ).toBe(false);
  });

  it('does not flag anything when nothing has been picked yet', () => {
    expect(isDuplicateImageHash('abc', { logoHash: null, coverHashes: [] })).toBe(false);
  });
});
