import { test, expect } from '@playwright/test';
import { SALON_SLUG, open } from './session';

// SEO-E2E-001 — docs/flows/dealer-seo/CASES.md
test('salon page: a make chip opens the salon × make page with only that make; an unknown make is 404', async ({ page }) => {
  // The stand runs next dev: the first hit of a route compiles it (often 10–20 s).
  test.setTimeout(120_000);
  await open(page, `/avtosalonlar/${SALON_SLUG}`);
  const chips = page.getByRole('navigation', { name: 'Markalar' });
  await expect(chips.getByRole('link', { name: /^Hamısı/ })).toHaveAttribute('aria-current', 'page');

  await chips.getByRole('link', { name: /^Kia\b/ }).click();
  await expect(page).toHaveURL(new RegExp(`/avtosalonlar/${SALON_SLUG}/kia$`), { timeout: 60_000 });
  await expect(page.getByRole('heading', { name: 'Kia elanları' })).toBeVisible();
  await expect(chips.getByRole('link', { name: /^Kia\b/ })).toHaveAttribute('aria-current', 'page');
  // Listing cards only: their links are /elanlar/<id>-<slug> (not "Yeni elan" → /elanlar/yarat).
  await expect(page.locator('a[href^="/elanlar/"]').first()).toBeVisible();
  const cards = (await page.locator('a[href^="/elanlar/"]').evaluateAll((as) =>
    as.map((a) => ({ href: a.getAttribute('href') ?? '', text: (a as HTMLElement).innerText })),
  )).filter((c) => /^\/elanlar\/\d+-/.test(c.href));
  expect(cards.length).toBeGreaterThan(0);
  for (const c of cards) expect(c.href).toMatch(/-kia-/);
  await expect(page).toHaveTitle(/Kia — Avtoline Test Motors/);

  const missing = await page.goto(`/avtosalonlar/${SALON_SLUG}/opel`);
  expect(missing?.status()).toBe(404);
});

test('sitemap lists the salon and its make pages; robots does not block salons', async ({ request }) => {
  const robots = await (await request.get('/robots.txt')).text();
  expect(robots).not.toMatch(/Disallow: \/avtosalonlar\s*$/m);
  const hubs = await (await request.get('/sitemaps/hubs.xml')).text();
  expect(hubs).toContain(`/avtosalonlar/${SALON_SLUG}</loc>`);
  expect(hubs).toContain(`/avtosalonlar/${SALON_SLUG}/kia</loc>`);
});
