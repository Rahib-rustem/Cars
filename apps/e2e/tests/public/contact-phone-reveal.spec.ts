import { test, expect, type Browser } from '@playwright/test';
import { createActiveListing } from './helpers/fixtures';

const RAW_PHONE = '+994551234567';

/** createActiveListing bootstraps/logs in as an admin using `page.request` in the SAME
 * browser context passed to it — reusing that `page` to then view the listing "anonymously"
 * would actually be viewing as the logged-in admin (who legitimately sees the real number).
 * A genuinely anonymous visitor needs a fresh, cookie-free context. */
async function newAnonymousPage(browser: Browser) {
  const context = await browser.newContext();
  return { context, page: await context.newPage() };
}

test.describe('contact phone masking + reveal', () => {
  test('anonymous visitor sees a masked number, reveal fetches the real one', async ({ page, browser }) => {
    test.slow(); // next dev cold-compiles /cars/[slug] on first visit — see docs/TESTING.md
    const listing = await createActiveListing(page);
    const { context, page: anon } = await newAnonymousPage(browser);
    try {
      // Pre-warm the route's compile in this same worker so the timed assertions below
      // aren't the ones eating next dev's first-visit compile cost.
      await anon.goto(`/elanlar/${listing.slug}`);
      await anon.waitForLoadState('networkidle');
      await anon.reload();

      const phoneRow = anon.getByText(/•/).first();
      await expect(phoneRow).toBeVisible({ timeout: 10000 });
      await expect(anon.getByText(RAW_PHONE)).toHaveCount(0);

      // The raw number must never have been in the page's own HTML/JSON in the first place —
      // not just hidden by CSS — since that's exactly what a scraper would read directly.
      const html = await anon.content();
      expect(html).not.toContain(RAW_PHONE);

      await anon.getByRole('button', { name: 'Nömrəni göstər' }).click();
      await expect(anon.getByText(RAW_PHONE)).toBeVisible({ timeout: 10000 });
    } finally {
      await context.close();
    }
  });

  test('reveal endpoint 429s after the per-IP cap and never leaks the number when blocked', async ({ page }) => {
    const listing = await createActiveListing(page);

    // Drain the limiter directly via API (default cap is 30/10min) — faster and more precise
    // than clicking a button 31 times.
    let lastStatus = 200;
    let lastBody: { phone?: string } = {};
    for (let i = 0; i < 31; i++) {
      const res = await page.request.get(`/api/cars/${listing.id}/contact-phone`);
      lastStatus = res.status();
      lastBody = res.ok() ? await res.json() : {};
    }
    expect(lastStatus).toBe(429);
    expect(lastBody.phone).toBeUndefined();
  });
});
