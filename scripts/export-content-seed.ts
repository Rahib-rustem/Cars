/**
 * Exports @cars/shared info page content to backend classpath JSON seed files.
 * Run: npx tsx scripts/export-content-seed.ts
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import az from '../packages/shared/src/info/content/az';
import en from '../packages/shared/src/info/content/en';
import ru from '../packages/shared/src/info/content/ru';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outRoot = path.join(__dirname, '../backend/src/main/resources/content-seed');

const locales = { az, en, ru } as const;

let count = 0;
for (const [locale, map] of Object.entries(locales)) {
  const dir = path.join(outRoot, locale);
  fs.mkdirSync(dir, { recursive: true });
  for (const [pageId, content] of Object.entries(map)) {
    const file = path.join(dir, `${pageId}.json`);
    fs.writeFileSync(file, JSON.stringify(content, null, 2) + '\n', 'utf8');
    count++;
  }
}

console.log(`Exported ${count} content pages to ${outRoot}`);
