#!/usr/bin/env node
/**
 * Collects six real salons from the external listing source — through a real browser, the way a
 * person would read them — for the real-dealer onboarding flow
 * (apps/e2e/tests/public/real-dealers-onboarding.spec.ts, docs/DEALER_FLOW_DEEP_DIVE.md).
 *
 * Per salon: name, address, opening hours, about text, the real logo and cover photos, and up to
 * three of its real listings (make, model, year, mileage, price, photos, "Sifarişlə" or not) whose
 * make and model exist in our catalog. Output: scripts/data/qa-real-dealers/ (gitignored — source
 * data must never reach git or production). Already-downloaded files are skipped, so a re-run only
 * fetches what is missing.
 *
 * The source is shared with the catalog checker queue: pages are opened one at a time with a pause
 * between them (~30 page loads in total).
 *
 * Run: node scripts/prep-qa-real-dealers.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(path.join(REPO, 'package.json'));
const { chromium } = require('@playwright/test');

const OUT = path.join(REPO, 'scripts/data/qa-real-dealers');
const PAUSE_MS = 4000;
const LISTINGS_PER_SALON = 3;
const MAX_PHOTOS = 10;
const MAX_PAGES_PER_SALON = 8;

// The source's origin, from the catalog fetcher (single place it is configured).
const ORIGIN = new URL(
  fs.readFileSync(path.join(REPO, 'scripts/fetch-external-posting-catalog.py'), 'utf8').match(/BASE_URL = "([^"]+)"/)[1],
).origin;

/** Who applies for what: official representatives name their makes; regular dealers don't. */
const SALONS = [
  { key: 'geely', slug: 'geely-azerbaijan', official: true, makes: ['Geely'], applicant: 'Kamran Əliyev' },
  { key: 'mitsubishi', slug: 'mitsubishi-azerbaijan', official: true, makes: ['Mitsubishi'], applicant: 'Leyla Hüseynova' },
  { key: 'kia', slug: 'kiamotorsazerbaijan', official: true, makes: ['Kia'], applicant: 'Tural Babayev' },
  { key: 'salam', slug: 'avtosalon-salam-avto', official: false, makes: [], applicant: 'Səbuhi Rzayev' },
  { key: 'lider', slug: 'avtosalon-lider', official: false, makes: [], applicant: 'Nigar Abbasova' },
  { key: 'drivetrain', slug: 'drive-train-import', official: false, makes: [], applicant: 'Orxan Məmmədli' },
];

const catalog = JSON.parse(fs.readFileSync(path.join(REPO, 'backend/src/main/resources/data/vehicle-catalog.json'), 'utf8'));
const norm = (s) => String(s ?? '').toLowerCase().replace(/[^a-z0-9]+/g, '');
/** What a person picks on our form for the source's make/model. A model inside a group (Mercedes
 * "C 300 4MATIC" in "C-Class") is offered only as its group, so that is what the dealer chooses. */
function inCatalog(make, model) {
  const mk = catalog.makes.find((m) => norm(m.name) === norm(make));
  if (!mk) return null;
  // a grouped model can also be listed flat in `models` — a named group still wins on the form
  // (an unnamed group is only a holder, its models are offered as they are)
  const group = (mk.modelGroups ?? []).find((g) => g.name && (g.models ?? []).some((m) => norm(m.name) === norm(model)));
  if (group) return { make: mk.name, model: group.name, sourceModel: model };
  const plain = (mk.models ?? []).find((m) => norm(m.name) === norm(model));
  return plain ? { make: mk.name, model: plain.name } : null;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const digits = (s) => Number(String(s ?? '').replace(/[^\d]/g, '') || 0);

async function download(page, url, dest) {
  if (fs.existsSync(dest) && fs.statSync(dest).size > 0) return dest;
  const res = await page.request.get(url);
  if (!res.ok()) throw new Error(`download ${res.status()} ${url}`);
  fs.writeFileSync(dest, await res.body());
  return dest;
}

async function readSalon(page, salon) {
  await page.goto(`${ORIGIN}/avtosalonlar/${salon.slug}`, { waitUntil: 'domcontentloaded', timeout: 60_000 });
  const info = await page.evaluate(() => {
    const text = (sel) => document.querySelector(sel)?.textContent?.replace(/\s+/g, ' ').trim() ?? null;
    const logoStyle = document.querySelector('.shop--logo')?.getAttribute('style') ?? '';
    const hours = [...document.querySelectorAll('.shop--header-info-block span')]
      .map((e) => e.textContent.trim())
      .find((t) => /\d{2}:\d{2}/.test(t)) ?? null;
    const covers = [...new Set([...document.querySelectorAll('img, [style]')]
      .flatMap((e) => [e.getAttribute('src'), (e.getAttribute('style') ?? '').match(/url\(([^)]+)\)/)?.[1]])
      .filter((u) => u && /\/uploads\/W1s/.test(u)))];
    const cards = [...document.querySelectorAll('.products-i')].map((e) => ({
      href: e.querySelector('a.products-i__link')?.getAttribute('href') ?? '',
      byOrder: /Sifarişlə/.test(e.textContent ?? ''),
    }));
    return {
      companyName: text('.shop--title'),
      address: text('.shop--location'),
      about: text('.shop--description-content'),
      hours,
      logoUrl: logoStyle.match(/url\(([^)]+)\)/)?.[1] ?? null,
      covers,
      cards,
    };
  });
  return info;
}

async function readListing(page, href, folder) {
  await page.goto(`${ORIGIN}${href.replace(/\/created$/, '')}`, { waitUntil: 'domcontentloaded', timeout: 60_000 });
  const data = await page.evaluate(() => {
    const props = Object.fromEntries([...document.querySelectorAll('.product-properties__i')].map((e) => [
      e.querySelector('.product-properties__i-name')?.textContent.trim(),
      e.querySelector('.product-properties__i-value')?.textContent.replace(/\s+/g, ' ').trim(),
    ]));
    const price = document.querySelector('.product-price__i--bold, .product-price')?.textContent ?? '';
    // the gallery: every photo is there as a 660×496 slide; its full-size original sits at /full/
    const photos = [...new Set(document.documentElement.innerHTML.match(/https:\/\/[^"' )]+\/uploads\/f660x496\/[^"' )]+/g) ?? [])];
    return { props, price, photos };
  });
  fs.mkdirSync(folder, { recursive: true });
  const photos = [];
  for (const [i, url] of data.photos.slice(0, MAX_PHOTOS).entries()) {
    const slide = url.replace(/&amp;/g, '&');
    const dest = path.join(folder, `${i}.jpg`);
    try {
      photos.push(await download(page, slide.replace('/uploads/f660x496/', '/uploads/full/'), dest));
    } catch {
      photos.push(await download(page, slide, dest)); // no original kept — the slide is the best there is
    }
  }
  return {
    make: data.props['Marka'],
    model: data.props['Model'],
    year: digits(data.props['Buraxılış ili']),
    mileage: digits(data.props['Yürüş']),
    price: digits(data.price),
    photos,
  };
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const dealers = [];
  try {
    for (const salon of SALONS) {
      const info = await readSalon(page, salon);
      if (!info.companyName) throw new Error(`${salon.slug}: salon page has no title (layout changed?)`);
      const dir = path.join(OUT, salon.key);
      fs.mkdirSync(dir, { recursive: true });
      const logo = info.logoUrl ? await download(page, info.logoUrl, path.join(dir, 'logo.jpg')) : null;
      const covers = [];
      for (const [i, url] of info.covers.slice(0, 3).entries()) {
        covers.push(await download(page, url.replace(/&amp;/g, '&'), path.join(dir, `cover-${i}.jpg`)));
      }
      const listings = [];
      for (const card of info.cards.slice(0, MAX_PAGES_PER_SALON)) {
        if (listings.length >= LISTINGS_PER_SALON) break;
        if (!card.href) continue;
        await sleep(PAUSE_MS);
        const id = card.href.match(/\/autos\/(\d+)/)?.[1];
        const l = await readListing(page, card.href, path.join(dir, `listing-${id}`));
        const known = inCatalog(l.make, l.model);
        // a by-order listing needs 7+ photos on our form; anything else 3+
        // the same salon posting the same car twice — our near-duplicate guard refuses the second
        const twin = listings.some((x) => x.make === known?.make && x.model === known?.model && x.year === l.year);
        if (!known || twin || l.photos.length < (card.byOrder ? 7 : 3) || !l.price) {
          console.log(`  skip ${card.href}: ${!known ? `${l.make} ${l.model} not in catalog` : twin ? 'the same car is already taken' : `${l.photos.length} photos, price ${l.price}`}`);
          continue;
        }
        listings.push({ ...l, ...known, byOrder: card.byOrder });
      }
      dealers.push({
        key: salon.key,
        official: salon.official,
        makes: salon.makes,
        applicant: salon.applicant,
        companyName: info.companyName,
        address: info.address,
        hours: info.hours,
        about: info.about,
        logo,
        covers,
        listings,
      });
      console.log(`${info.companyName}: logo=${!!logo} covers=${covers.length} listings=${listings.map((l) => `${l.make} ${l.model}${l.byOrder ? ' (sifarişlə)' : ''}`).join(', ')}`);
      await sleep(PAUSE_MS);
    }
  } finally {
    await browser.close();
  }
  const out = path.join(OUT, 'manifest.json');
  fs.writeFileSync(out, JSON.stringify({ collectedAt: new Date().toISOString(), dealers }, null, 2));
  console.log(`Wrote ${out}`);
}

main().catch((e) => { console.error(e); process.exit(1); });
