import { test, expect } from '@playwright/test';
import { NO_SESSION, open, sessionOf } from './session';

// DA-UI-011 — docs/flows/dealer-analytics/CASES.md
test.use({ storageState: sessionOf('owner') });

test('a buyer opening a live listing shows up in today\'s row of its statistics', async ({ page, browser }) => {
  // The stand runs next dev: the first hit of a route compiles it (often 10–20 s).
  test.setTimeout(120_000);
  const listings = await (await page.request.get('/api/dashboard/listings?size=50')).json();
  const car = listings.content.find((c: { status: string; slug: string }) => c.status === 'ACTIVE' && c.slug);
  expect(car, 'a live seeded listing').toBeTruthy();

  await open(page, '/dashboard');
  await expect(page.getByText('Elanlarınızın fəaliyyəti')).toBeVisible();
  await expect(page.getByTestId('activity-views-delta')).toBeVisible();

  const statsUrl = `/dashboard/listings/${car.id}/stats`;
  await open(page, statsUrl);
  await expect(page.getByRole('img', { name: /./ }).first()).toBeVisible();
  const todayViews = async () => Number((await page.locator('tbody tr').first().locator('td').nth(1).innerText()).trim());
  const before = await todayViews();

  // The setup re-seeds the dealer, so every run views a listing id this IP has not viewed
  // yet — the stand's one-view-per-IP-per-15-min rule counts it.
  const visitor = await browser.newContext(NO_SESSION);
  const vp = await visitor.newPage();
  const beacon = vp.waitForResponse((r) => r.url().includes(`/cars/${car.id}/view`) && r.request().method() === 'POST');
  await vp.goto(`/elanlar/${car.slug}`);
  const res = await beacon;
  expect(res.status()).toBeLessThan(300);
  await visitor.close();

  await expect.poll(async () => {
    await page.reload();
    return todayViews();
  }, { timeout: 45_000 }).toBe(before + 1);
  // The listing list carries the same 30-day figures.
  await open(page, '/dashboard/listings');
  await expect(page.getByTestId(`listing-stats30d-${car.id}`)).toBeVisible();
});
