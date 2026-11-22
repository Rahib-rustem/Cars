// Generates the Avtoline favicon / app-icon set from one vector mark, and places the original logo
// on the square logo and the share image (2026-11-17).
// Run from the repo root: node scripts/brand/generate-brand-assets.cjs  → apps/public/public/
// Change the mark or colours here and re-run; never edit the PNGs by hand.
// Spec: icons square with ~10 % margin, no text, legible at 16 px; apple-touch-icon opaque;
// favicon.ico = 16+32+48; share image 1200×630 under 300 KB with the logo in the centre 630×630.
const sharp = require('sharp');
const fs = require('fs');
const path = require('path');
const OUT = process.argv[2] ?? path.resolve(__dirname, '../../apps/public/public');
fs.mkdirSync(OUT, { recursive: true });

const BG = '#191919', OR = '#E07B2E', WH = '#EDEDED';
// The mark (2026-11-17, user's pick «C1»): an italic A whose crossbar shoots out to the right as a
// motion line, and a white dashed road centre line running up between its legs (the legs read as the
// road's edges). No car, no other text. Uppercase, sharp and orange, it stays clear of the lowercase,
// rounded, red «auto.az». Drawn upright on a 512 grid, then slanted 12°.
const MARK_A = 'M96 410 L210 102 L302 102 L416 410 L334 410 L256 186 L178 410 Z';
const MARK_BAR = 'M190 288 L476 300 L190 326 Z';
// dashes shrink towards the horizon: two below the crossbar, two above it
const MARK_ROAD = [
  'M243 410 L269 410 L266 366 L246 366 Z',
  'M249 350 L263 350 L262 336 L250 336 Z',
  'M251 270 L261 270 L260 248 L252 248 Z',
  'M253 232 L259 232 L258.5 218 L253.5 218 Z',
];
// Tab sizes (16–48 px, and favicon.svg, which tabs draw at that size): the four fine dashes fall
// below one pixel there and vanish (user, 2026-11-22: «A iconun ortasında yol xətləri görünmür»).
// Two thick, long dashes instead: one below the crossbar, one above it, each ≥ 1 px wide at 16 px.
const MARK_ROAD_SMALL = [
  'M226 410 L286 410 L278 340 L234 340 Z',
  'M239 282 L273 282 L268 226 L244 226 Z',
];
const markAt = (cx, cy, scale, road = MARK_ROAD) =>
  `<g transform="translate(${cx} ${cy}) scale(${scale}) translate(-262 -256) translate(256 256) skewX(-12) translate(-256 -256)">` +
  `<path fill="${OR}" d="${MARK_A}"/><path fill="${OR}" d="${MARK_BAR}"/>` +
  road.map((d) => `<path fill="${WH}" d="${d}"/>`).join('') + '</g>';

const svg = (w, h, body, bg) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${bg ?? ''}${body}</svg>`;

// favicon / app icon: rounded dark square, the A inside a ~10 % margin
const iconRounded = svg(512, 512, markAt(256, 256, 1), `<rect width="512" height="512" rx="112" fill="${BG}"/>`);
const iconSmall = svg(512, 512, markAt(256, 256, 1, MARK_ROAD_SMALL), `<rect width="512" height="512" rx="112" fill="${BG}"/>`);
// full-bleed (apple-touch, maskable): the platform rounds it; the A inside the 80 % safe circle
const iconFull = svg(512, 512, markAt(256, 256, 0.82), `<rect width="512" height="512" fill="${BG}"/>`);
// The logo is NOT generated: it is the site header's text logo «Avtoline» (AvtolineLogo — orange
// «Avto», dark «line»), rendered once by render-header-wordmark.cjs to brand/avtoline-wordmark.png.
// The A above is the favicon / app icon only (user, 2026-11-17: «faviconla logonu qarışdırma»;
// «logo əvvəldən headerdə olan Avtoline yazısıdır»). The square logo and the share image place that
// wordmark, unchanged, on white — as it stands in the header.
const WORDMARK = path.resolve(__dirname, '../../apps/public/public/brand/avtoline-wordmark.png');
const WHITE = '#FFFFFF';

// favicon.ico holding PNG frames (supported by every current browser)
function ico(frames) {
  const head = Buffer.alloc(6 + 16 * frames.length);
  head.writeUInt16LE(0, 0); head.writeUInt16LE(1, 2); head.writeUInt16LE(frames.length, 4);
  let offset = head.length;
  frames.forEach(({ size, data }, i) => {
    const e = 6 + 16 * i;
    head.writeUInt8(size, e); head.writeUInt8(size, e + 1);
    head.writeUInt16LE(1, e + 4); head.writeUInt16LE(32, e + 6);
    head.writeUInt32LE(data.length, e + 8); head.writeUInt32LE(offset, e + 12);
    offset += data.length;
  });
  return Buffer.concat([head, ...frames.map((f) => f.data)]);
}

(async () => {
  const w = (name, s) => fs.writeFileSync(path.join(OUT, name), s);
  fs.mkdirSync(path.join(OUT, 'icons'), { recursive: true });
  w('favicon.svg', iconSmall);
  const png = (s, size) => sharp(Buffer.from(s), { density: 300 }).resize(size, size).png({ compressionLevel: 9 });
  for (const n of [48, 96, 192, 512]) await png(n <= 96 ? iconSmall : iconRounded, n).toFile(path.join(OUT, `favicon-${n}x${n}.png`));
  const frames = [];
  for (const n of [16, 32, 48]) frames.push({ size: n, data: await png(iconSmall, n).toBuffer() });
  w('favicon.ico', ico(frames));
  for (const n of [192, 512]) await png(iconFull, n).toFile(path.join(OUT, 'icons', `maskable-${n}x${n}.png`));
  await png(iconFull, 180).flatten({ background: BG }).toFile(path.join(OUT, 'apple-touch-icon.png'));
  // square logo (Organization.logo): the header wordmark, ~10 % margin, on white
  const word = await sharp(WORDMARK).trim().toBuffer();
  const onWhite = (w, h, width) => sharp(word).resize({ width }).toBuffer()
    .then((buf) => sharp({ create: { width: w, height: h, channels: 3, background: WHITE } })
      .composite([{ input: buf, gravity: 'centre' }]));
  await (await onWhite(512, 512, 410)).png({ compressionLevel: 9 }).toFile(path.join(OUT, 'logo-512x512.png'));
  // share image 1200×630: the wordmark inside the centre 630×630
  await (await onWhite(1200, 630, 600)).jpeg({ quality: 90, mozjpeg: true }).toFile(path.join(OUT, 'og-default.jpg'));
  // the admin panel had no favicon at all before 2026-11-17
  const ADMIN = path.resolve(__dirname, '../../apps/admin/public');
  if (!process.argv[2]) {
    fs.mkdirSync(ADMIN, { recursive: true });
    for (const f of ['favicon.svg', 'favicon.ico']) fs.copyFileSync(path.join(OUT, f), path.join(ADMIN, f));
  }
  console.log(`brand assets written to ${OUT}`);
})();
