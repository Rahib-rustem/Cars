// Generates the Avtoline icon / logo / share-image set from one vector mark (2026-11-17).
// Run from the repo root: node scripts/brand/generate-brand-assets.cjs  → apps/public/public/
// Change the mark, colours or wordmark here and re-run; never edit the PNGs by hand.
// Spec: icons square with ~10 % margin, no text, legible at 16 px; apple-touch-icon opaque;
// favicon.ico = 16+32+48; share image 1200×630 under 300 KB with the logo in the centre 630×630.
const sharp = require('sharp');
const fs = require('fs');
const path = require('path');
const OUT = process.argv[2] ?? path.resolve(__dirname, '../../apps/public/public');
fs.mkdirSync(OUT, { recursive: true });

const BG = '#191919', OR = '#E07B2E', WH = '#EDEDED';
// The mark (2026-11-17, user's pick «A2»): an italic A whose crossbar shoots out to the right as a
// motion line — no car, no text beyond the one letter. Uppercase, sharp and orange, it stays clear of
// the lowercase, rounded, red «auto.az». Drawn upright on a 512 grid, then slanted 12° like the wordmark.
const MARK_A = 'M96 410 L210 102 L302 102 L416 410 L334 410 L256 186 L178 410 Z';
const MARK_BAR = 'M190 288 L476 300 L190 326 Z';
const markAt = (cx, cy, scale) =>
  `<g transform="translate(${cx} ${cy}) scale(${scale}) translate(-262 -256) translate(256 256) skewX(-12) translate(-256 -256)">` +
  `<path fill="${OR}" d="${MARK_A}"/><path fill="${OR}" d="${MARK_BAR}"/></g>`;

// AVTOLINE — bold italic, straight strokes (cap height 100, stroke 22), outlined: no font needed
const L = {
  // the mark's A at cap height 100 (legs only); its bar is added in wordmark(), kept inside the letter
  A: [104, 'M0 100 L37 0 L67 0 L104 100 L77 100 L52 27 L27 100 Z'],
  V: [82, 'M0 0 L22 0 L41 68 L60 0 L82 0 L52 100 L30 100 Z'],
  T: [76, 'M0 0 L76 0 L76 20 L49 20 L49 100 L27 100 L27 20 L0 20 Z'],
  O: [84, 'M30 0 L54 0 Q84 0 84 30 L84 70 Q84 100 54 100 L30 100 Q0 100 0 70 L0 30 Q0 0 30 0 Z M34 22 Q22 22 22 34 L22 66 Q22 78 34 78 L50 78 Q62 78 62 66 L62 34 Q62 22 50 22 Z'],
  L: [66, 'M0 0 L22 0 L22 80 L66 80 L66 100 L0 100 Z'],
  I: [22, 'M0 0 L22 0 L22 100 L0 100 Z'],
  N: [80, 'M0 0 L22 0 L58 60 L58 0 L80 0 L80 100 L58 100 L22 40 L22 100 L0 100 Z'],
  E: [66, 'M0 0 L66 0 L66 20 L22 20 L22 40 L60 40 L60 60 L22 60 L22 80 L66 80 L66 100 L0 100 Z'],
};
const GAP = 12;
// optical kerning: diagonal pairs sit closer
const KERN = { AV: -22, VT: -8 };
function wordmark(avtoFill) {
  let x = 0, out = '';
  const chars = [...'AVTOLINE'];
  for (const [i, ch] of chars.entries()) {
    const [w, d] = L[ch];
    out += `<path fill-rule="evenodd" fill="${i < 4 ? avtoFill : OR}" transform="translate(${x} 0)" d="${d}"/>`;
    if (ch === 'A') out += `<path fill="${avtoFill}" transform="translate(${x} 0)" d="M30 61 L88 65 L27 73 Z"/>`;
    x += w + GAP + (KERN[ch + (chars[i + 1] ?? '')] ?? 0);
  }
  return { svg: `<g transform="skewX(-12)">${out}</g>`, width: x - GAP };
}
const word = (fill, cx, top, scale) => {
  const w = wordmark(fill);
  // italic skew shifts the top left by tan(12°)*100 ≈ 21: centre the slanted word optically
  return `<g transform="translate(${cx - (w.width * scale) / 2 + 10 * scale} ${top}) scale(${scale})">${w.svg}</g>`;
};

const svg = (w, h, body, bg) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${bg ?? ''}${body}</svg>`;

// favicon / app icon: rounded dark square, the A inside a ~10 % margin
const iconRounded = svg(512, 512, markAt(256, 256, 1), `<rect width="512" height="512" rx="112" fill="${BG}"/>`);
// full-bleed (apple-touch, maskable): the platform rounds it; the A inside the 80 % safe circle
const iconFull = svg(512, 512, markAt(256, 256, 0.82), `<rect width="512" height="512" fill="${BG}"/>`);
// the logo is the wordmark: dark AVTO for light grounds, light AVTO for dark ones
const WORD_W = wordmark(BG).width;
const logoLight = svg(Math.ceil(WORD_W + 60), 140, word(BG, (WORD_W + 60) / 2, 20, 1));
const logoDark = svg(Math.ceil(WORD_W + 60), 140, word(WH, (WORD_W + 60) / 2, 20, 1), `<rect width="100%" height="100%" fill="${BG}"/>`);
// square logo on a transparent background: the A over the wordmark, ~10 % margin
const logoSquare = svg(512, 512, markAt(256, 196, 0.62) + word(BG, 256, 340, 0.62));
// share image 1200×630: everything inside the centre 630×630
const og = svg(1200, 630, markAt(600, 236, 0.78) + word(WH, 600, 420, 0.82),
  `<rect width="1200" height="630" fill="${BG}"/><rect x="0" y="606" width="1200" height="24" fill="${OR}"/>`);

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
  w('favicon.svg', iconRounded);
  w('logo.svg', logoLight);
  w('logo-dark.svg', logoDark);
  const png = (s, size) => sharp(Buffer.from(s), { density: 300 }).resize(size, size).png({ compressionLevel: 9 });
  for (const n of [48, 96, 192, 512]) await png(iconRounded, n).toFile(path.join(OUT, `favicon-${n}x${n}.png`));
  const frames = [];
  for (const n of [16, 32, 48]) frames.push({ size: n, data: await png(iconRounded, n).toBuffer() });
  w('favicon.ico', ico(frames));
  for (const n of [192, 512]) await png(iconFull, n).toFile(path.join(OUT, 'icons', `maskable-${n}x${n}.png`));
  await png(iconFull, 180).flatten({ background: BG }).toFile(path.join(OUT, 'apple-touch-icon.png'));
  await png(logoSquare, 512).toFile(path.join(OUT, 'logo-512x512.png'));
  await sharp(Buffer.from(og), { density: 150 }).resize(1200, 630).jpeg({ quality: 88, mozjpeg: true }).toFile(path.join(OUT, 'og-default.jpg'));
  // the admin panel had no favicon at all before 2026-11-17
  const ADMIN = path.resolve(__dirname, '../../apps/admin/public');
  if (!process.argv[2]) {
    fs.mkdirSync(ADMIN, { recursive: true });
    for (const f of ['favicon.svg', 'favicon.ico']) fs.copyFileSync(path.join(OUT, f), path.join(ADMIN, f));
  }
  console.log(`brand assets written to ${OUT}`);
})();
