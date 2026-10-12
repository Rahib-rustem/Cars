import { describe, expect, it } from 'vitest';
import { BUSINESS_DOCUMENT_MEDIA, LISTING_MEDIA } from './constants';
import { classifyVideoDuration, validateBusinessDocumentFile } from './validateMediaFile';

function file(type: string, size: number): File {
  return new File([new Uint8Array(size)], 'doc', { type });
}

describe('validateBusinessDocumentFile', () => {
  it('accepts jpeg, png, webp and pdf within the size cap', () => {
    for (const type of BUSINESS_DOCUMENT_MEDIA.types) {
      expect(validateBusinessDocumentFile(file(type, 1024))).toEqual({ ok: true });
    }
  });

  it('rejects empty files', () => {
    expect(validateBusinessDocumentFile(file('image/jpeg', 0))).toEqual({ ok: false, error: 'empty' });
  });

  it('rejects unsupported mime types', () => {
    expect(validateBusinessDocumentFile(file('image/gif', 1024))).toEqual({ ok: false, error: 'type' });
    expect(validateBusinessDocumentFile(file('application/msword', 1024))).toEqual({ ok: false, error: 'type' });
  });

  it('rejects files over 10 MB', () => {
    expect(validateBusinessDocumentFile(file('application/pdf', BUSINESS_DOCUMENT_MEDIA.maxBytes + 1)))
      .toEqual({ ok: false, error: 'size' });
  });

  it('accepts a file exactly at the 10 MB cap', () => {
    expect(validateBusinessDocumentFile(file('image/jpeg', BUSINESS_DOCUMENT_MEDIA.maxBytes)))
      .toEqual({ ok: true });
  });
});

describe('classifyVideoDuration', () => {
  it('rejects a video shorter than minVideoSeconds', () => {
    expect(classifyVideoDuration(LISTING_MEDIA.minVideoSeconds - 1)).toEqual({ ok: false, error: 'duration' });
  });

  it('accepts a video exactly at minVideoSeconds', () => {
    expect(classifyVideoDuration(LISTING_MEDIA.minVideoSeconds)).toEqual({ ok: true });
  });

  it('accepts a video within range, no trim needed', () => {
    expect(classifyVideoDuration(45)).toEqual({ ok: true });
  });

  it('accepts a video exactly at maxVideoSeconds, no trim needed', () => {
    expect(classifyVideoDuration(LISTING_MEDIA.maxVideoSeconds)).toEqual({ ok: true });
  });

  it('flags a video just over maxVideoSeconds as needing trim, not a hard rejection', () => {
    expect(classifyVideoDuration(LISTING_MEDIA.maxVideoSeconds + 1)).toEqual({ ok: false, error: 'needsTrim' });
  });

  it('flags a video well over maxVideoSeconds (but trim-eligible) as needsTrim', () => {
    expect(classifyVideoDuration(300)).toEqual({ ok: false, error: 'needsTrim' });
  });

  it('accepts a video exactly at the raw trim ceiling as still trim-eligible', () => {
    expect(classifyVideoDuration(LISTING_MEDIA.maxRawVideoSecondsBeforeTrim)).toEqual({ ok: false, error: 'needsTrim' });
  });

  it('hard-rejects a video past the raw trim ceiling — not realistic even with trimming', () => {
    expect(classifyVideoDuration(LISTING_MEDIA.maxRawVideoSecondsBeforeTrim + 1)).toEqual({ ok: false, error: 'duration' });
  });
});
