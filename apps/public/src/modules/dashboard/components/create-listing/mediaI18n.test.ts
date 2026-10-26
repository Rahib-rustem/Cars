import { describe, expect, it } from 'vitest';
import az from '@cars/shared/i18n/translations/az';
import en from '@cars/shared/i18n/translations/en';
import ru from '@cars/shared/i18n/translations/ru';
import { ERROR_I18N_KEYS } from '@cars/shared/errors';

/**
 * Upload texts exist in az/en/ru, are not blank, keep their {{placeholders}}, and every media
 * ErrorCode the backend answers has a message (docs/flows/media/CASES.md MEDIA-I18N-*).
 */
const PREFIXES = ['listing.media.', 'media.'];

/** ErrorCode.java media.* codes (FLOW.md §6). */
const BACKEND_MEDIA_CODES_WITH_TEXT = [
  'media.not_found', 'media.unsupported_type', 'media.decode_failed', 'media.storage_read_failed',
  'media.probe_failed', 'media.video_too_large', 'media.image_too_large', 'media.cover_dimensions',
  'media.image_dimensions', 'media.image_blurry', 'media.image_framed', 'media.image_screenshot',
  'media.video_duration', 'media.document_too_large', 'media.not_authorized', 'media.path_forbidden',
  'media.path_invalid', 'media.url_invalid', 'media.url_fetch_failed', 'media.url_forbidden_host',
  'media.presign_rate_limit',
];
/** 🐞 MEDIA-I18N-004 — present in ErrorCode.java, no text in any language. */
const BACKEND_MEDIA_CODES_WITHOUT_TEXT = [
  'media.video_trim_required', 'media.video_trim_invalid', 'media.video_trim_failed',
  'media.draft_required', 'media.draft_rate_limit',
];

type Dict = Record<string, string>;
const dicts: Record<string, Dict> = { az: az as Dict, en: en as unknown as Dict, ru: ru as unknown as Dict };

const keys = (d: Dict) => Object.keys(d).filter((k) => PREFIXES.some((p) => k.startsWith(p))).sort();
const messageKey = (code: string) => (ERROR_I18N_KEYS as Record<string, string>)[code] ?? `error.${code}`;
const placeholders = (s: string) => (s.match(/\{\{?\s*\w+\s*\}?\}/g) ?? []).map((p) => p.replace(/[{}\s]/g, '')).sort();

describe('media upload texts — az / en / ru', () => {
  it('the same listing.media.* / media.* keys exist in all three languages', () => {
    expect(keys(dicts.en)).toEqual(keys(dicts.az));
    expect(keys(dicts.ru)).toEqual(keys(dicts.az));
    expect(keys(dicts.az).length).toBeGreaterThan(40);
  });

  it.each(['az', 'en', 'ru'])('%s: no media text is blank', (lang) => {
    expect(keys(dicts[lang]).filter((k) => !dicts[lang][k]?.trim())).toEqual([]);
  });

  it.each(['en', 'ru'])('%s: every placeholder of the Azerbaijani text is kept ({count}, {max}, …)', (lang) => {
    const broken = keys(dicts.az).filter((k) => JSON.stringify(placeholders(dicts.az[k])) !== JSON.stringify(placeholders(dicts[lang][k] ?? '')));
    expect(broken).toEqual([]);
  });

  it.each(['en', 'ru'])('%s: no media text left identical to Azerbaijani', (lang) => {
    const same = keys(dicts.az).filter((k) => dicts.az[k].trim().length > 8 && dicts[lang][k] === dicts.az[k]
      && !/^[\d\s.,:×x%-]+$|MB|JPG|MP4/i.test(dicts.az[k]) && !/^[{}\w/\s]*$/.test(dicts.az[k]));
    expect(same).toEqual([]);
  });

  it.each(['az', 'en', 'ru'])('%s: every media error code with a message has it', (lang) => {
    expect(BACKEND_MEDIA_CODES_WITH_TEXT.filter((c) => !dicts[lang][messageKey(c)])).toEqual([]);
  });

  it.each(['az', 'en', 'ru'])('%s: image_dimensions text shows the measured size and the range', (lang) => {
    expect(placeholders(dicts[lang][messageKey('media.image_dimensions')])).toEqual(['height', 'max', 'min', 'width']);
  });

  it.fails.each(['az', 'en', 'ru'])('%s: trim and guest-draft codes have a message too — BUG MEDIA-I18N-004', (lang) => {
    expect(BACKEND_MEDIA_CODES_WITHOUT_TEXT.filter((c) => !dicts[lang][messageKey(c)])).toEqual([]);
  });

  // 🐞 MEDIA-I18N-005: MediaService.MAX_DOCUMENT_BYTES is 3 MB; the text promises 10 MB.
  it.fails.each(['az', 'en', 'ru'])('%s: document_too_large states the real 3 MB limit — BUG MEDIA-I18N-005', (lang) => {
    expect(dicts[lang][messageKey('media.document_too_large')]).toMatch(/\b3\s?(MB|МБ)/);
  });
});
