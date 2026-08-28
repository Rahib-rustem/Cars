import { describe, expect, it } from 'vitest';
import { BUSINESS_DOCUMENT_MEDIA } from './constants';
import { validateBusinessDocumentFile } from './validateMediaFile';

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
