// Renders the site header's AvtolineLogo («Avto» #EA580C + «line» #111827, Inter 800,
// letter-spacing -0.04em — packages/ui/src/components/brand/AvtolineLogo.tsx) once, large and on a
// transparent background, to apps/public/public/brand/avtoline-wordmark.png. That image is the logo
// the share image and Organization.logo use (user, 2026-11-17: the logo is the header's text logo,
// kept as it is). Re-run only if the header logo itself changes:
//   node scripts/brand/render-header-wordmark.cjs && node scripts/brand/generate-brand-assets.cjs
const { chromium } = require('playwright');
const path = require('path');
const OUT = path.resolve(__dirname, '../../apps/public/public/brand/avtoline-wordmark.png');
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ deviceScaleFactor: 2 });
  await page.setContent(`<!doctype html><html><head>
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@800&display=block">
    <style>html,body{margin:0;background:transparent}
    #logo{display:inline-flex;padding:40px;font:800 400px/1 Inter,sans-serif;letter-spacing:-0.04em}
    .a{color:#EA580C}.l{color:#111827}</style></head>
    <body><span id="logo"><span class="a">Avto</span><span class="l">line</span></span></body></html>`, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  const ok = await page.evaluate(() => document.fonts.check('800 400px Inter'));
  if (!ok) throw new Error('Inter 800 did not load — the wordmark would render in a fallback font');
  await page.locator('#logo').screenshot({ path: OUT, omitBackground: true });
  await browser.close();
  console.log(`header wordmark written to ${OUT}`);
})();
