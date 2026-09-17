import { describe, expect, it } from 'vitest';
import { fileContentHash, hasHashCollision, isDuplicateImageHash } from './fileHash';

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

describe('hasHashCollision', () => {
  it('flags a hash already present in the tracked set — e.g. a listing '
    + 'photo picked twice, with no separate logo slot to special-case', () => {
    expect(hasHashCollision('abc', ['xyz', 'abc'])).toBe(true);
  });

  it('does not flag a genuinely new hash', () => {
    expect(hasHashCollision('new-hash', ['xyz', 'abc'])).toBe(false);
  });

  it('does not flag anything against an empty set', () => {
    expect(hasHashCollision('abc', [])).toBe(false);
  });

  it('works against a Map\'s .values() iterator directly — the exact shape '
    + "Step3Media tracks a listing's currently-added photos in, keyed by url", () => {
    const tracked = new Map([
      ['blob:a', 'hash-a'],
      ['blob:b', 'hash-b'],
    ]);
    expect(hasHashCollision('hash-b', tracked.values())).toBe(true);
    expect(hasHashCollision('hash-c', tracked.values())).toBe(false);
  });
});
