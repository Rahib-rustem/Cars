import { describe, expect, it } from 'vitest';
import { LISTING_MEDIA } from './constants';
import { classifyVideoDuration } from './validateMediaFile';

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
