/**
 * Strict gate: public info fallbacks must not contain diler/dealer/дилер
 * after sanitize (showroom program paused).
 *
 * Run: node --experimental-strip-types scripts/assert-no-dealer-lexicon.mjs
 * or via tsx if available.
 */
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');

async function load() {
  // Prefer compiled/TS path through monorepo alias — fall back to dynamic import of source via tsx.
  try {
    return await import(pathToFileURL(path.join(root, 'packages/shared/src/info/index.ts')).href);
  } catch {
    const require = createRequire(import.meta.url);
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require('../packages/shared/src/info/index.ts');
  }
}

const info = await load();
const {
  sanitizePublicInfoContent,
  containsPausedDealerLexicon,
  getInfoPageContent,
} = info;

const locales = ['az', 'en', 'ru'];
const pageIds = [
  'about',
  'contact',
  'faq',
  'terms',
  'privacy',
  'cookies',
  'safety',
  'posting-rules',
  'law',
  'order-recommendations',
];

let failed = 0;
for (const locale of locales) {
  for (const pageId of pageIds) {
    const raw = getInfoPageContent?.(locale, pageId);
    if (!raw) continue;
    const sanitized = sanitizePublicInfoContent(raw);
    const flat = JSON.stringify(sanitized);
    if (containsPausedDealerLexicon(flat) || /\bdiler\b|\bdealer\b|\bдилер\b/i.test(flat)) {
      console.error(`FAIL ${locale}/${pageId}`);
      failed += 1;
    }
  }
}

if (failed > 0) {
  console.error(`Strict dealer lexicon check failed: ${failed} page(s)`);
  process.exit(1);
}
console.log('OK — no paused dealer lexicon in public info fallbacks');
