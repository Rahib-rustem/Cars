import { describe, expect, it } from 'vitest';
import { getT } from './index';
import { createTranslator, type TranslationDictionary, type TranslationKey } from './runtime';

/**
 * Plural variants are looked up as `{key}.{cldrCategory}`, so the interesting cases are
 * the numbers where locales disagree: Russian sends 1 and 21 to `one`, 2 and 22 to `few`,
 * but 11 and 25 to the genitive plural, while English only ever splits 1 from the rest.
 */
describe('plural-aware t()', () => {
  it('uses the English singular for 1 only', () => {
    const t = getT('en');

    expect(t('seo.hub.count', { count: '1' })).toBe('1 listing');

    for (const count of ['0', '2', '5', '11', '21', '100']) {
      expect(t('seo.hub.count', { count })).toBe(`${count} listings`);
    }
  });

  it('follows Russian one/few/many across the ranges that trip naive pluralisation', () => {
    const t = getT('ru');

    for (const count of ['1', '21', '101']) {
      expect(t('seo.hub.count', { count })).toBe(`${count} объявление`);
    }
    for (const count of ['2', '4', '22', '34']) {
      expect(t('seo.hub.count', { count })).toBe(`${count} объявления`);
    }
    // 0, the 5–20 block and 25+ all take the genitive plural — 11 in particular must not
    // follow 1, which is exactly what a `count === 1` check would get wrong.
    for (const count of ['0', '5', '11', '14', '25', '100']) {
      expect(t('seo.hub.count', { count })).toBe(`${count} объявлений`);
    }
  });

  it('keeps a single Azerbaijani form after every numeral', () => {
    const t = getT('az');

    for (const count of ['0', '1', '2', '5', '11', '21']) {
      expect(t('seo.hub.count', { count })).toBe(`${count} elan`);
    }
  });

  it('falls back to Azerbaijani for an unsupported locale', () => {
    // @ts-expect-error — guarding the runtime path a bad cookie or URL segment can reach
    expect(getT('de')('seo.hub.count', { count: '2' })).toBe('2 elan');
  });
});

/** A dictionary is a closed key union, so edge-case fixtures have to be cast in. */
function fixture(entries: Record<string, string>): TranslationDictionary {
  return entries as unknown as TranslationDictionary;
}

const KEY = 'x' as TranslationKey;

describe('createTranslator', () => {
  it('falls back to the base entry when the locale has no variant for that category', () => {
    const t = createTranslator(fixture({ x: '{{count}} items', 'x.one': '{{count}} item' }), 'ru');

    // Russian selects `few` for 3; only `one` is defined, so the base entry wins.
    expect(t(KEY, { count: '3' })).toBe('3 items');
  });

  it('returns the key itself when the dictionary has no entry', () => {
    expect(createTranslator(fixture({}), 'az')(KEY)).toBe('x');
  });

  it('ignores a non-numeric or empty count but still interpolates it', () => {
    const t = createTranslator(fixture({ x: '{{count}} listings', 'x.one': '{{count}} listing' }), 'en');

    expect(t(KEY, { count: '2+' })).toBe('2+ listings');
    expect(t(KEY, { count: '' })).toBe(' listings');
  });

  it('does not consult a variant when no count is passed', () => {
    const t = createTranslator(fixture({ x: 'listings', 'x.one': 'listing' }), 'en');

    expect(t(KEY)).toBe('listings');
  });

  it('replaces every occurrence of every placeholder', () => {
    const t = createTranslator(fixture({ x: '{{make}} {{model}} — {{make}}' }), 'az');

    expect(t(KEY, { make: 'BMW', model: '320' })).toBe('BMW 320 — BMW');
  });

  it('leaves an unknown placeholder untouched rather than blanking it', () => {
    const t = createTranslator(fixture({ x: '{{make}} {{model}}' }), 'az');

    expect(t(KEY, { make: 'BMW' })).toBe('BMW {{model}}');
  });
});
