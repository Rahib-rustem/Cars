import { execFileSync } from 'node:child_process';
import { expect, test, type Page } from '@playwright/test';
import { adminApi, approveListing } from '../support/admin';
import { duplicateListingPhotos, fillVehicleDetailsUpToMedia, getMyLatestListing } from './helpers/createListingFlow';

/**
 * By-order price, as the source shows it (docs/CUSTOMS.md §1a, 2026-11-03), in a real browser:
 * the dealer's one "Gömrük qiymətə daxildir" checkbox in the create form, the optional delivered
 * price ("Bakı təhvili"), and what buyers then see — "Qiymət nədən ibarətdir" on the listing page,
 * "Xaricdən gətirilir" instead of a city, "Sifarişlə" on the card — plus edit hydration.
 *
 * Needs the isolated stand (scripts/e2e/stack.sh up): becoming a live dealer is not under test
 * here, so the dealer is set up straight in the stand's own throwaway Postgres container.
 */

const STAND_PG = 'cars-e2e-postgres';
const SHOTS = 'test-results/order-price';

function standSql(sql: string): void {
  execFileSync('docker', ['exec', STAND_PG, 'psql', '-U', 'postgres', '-d', 'carsdb', '-v', 'ON_ERROR_STOP=1', '-c', sql]);
}

async function csrf(page: Page): Promise<Record<string, string>> {
  const { headerName, token } = await (await page.request.get('/api/auth/csrf')).json();
  return { [headerName]: token };
}

async function otpLogin(page: Page, phone: string) {
  const send = await page.request.post('/api/auth/otp/send', { headers: await csrf(page), data: { phone } });
  if (!send.ok()) throw new Error(`OTP send failed (${send.status()}): ${await send.text()}`);
  const { code } = await send.json();
  const verify = await page.request.post('/api/auth/otp/verify', { headers: await csrf(page), data: { phone, code } });
  if (!verify.ok()) throw new Error(`OTP verify failed (${verify.status()}): ${await verify.text()}`);
  return verify.json();
}

/**
 * A fresh live dealer (active salon with its public page slug — approval gives one in the real
 * flow, and the listing page's dealer card needs it), signed in on `page` with a DEALER session.
 * Returns the company name.
 */
async function signInAsLiveDealer(page: Page): Promise<string> {
  const phone = `+99450${Math.floor(1000000 + Math.random() * 8999999)}`;
  const buyer = await otpLogin(page, phone);
  const userId = Number(buyer.userId);
  standSql(
    `UPDATE users SET role = 'DEALER', first_name = 'Rauf', last_name = 'Əliyev' WHERE id = ${userId};
     INSERT INTO dealers (company_name, slug, user_id, salon_status, verified, city, phone)
     VALUES ('Order Price Motors ${userId}', 'order-price-motors-${userId}', ${userId}, 'ACTIVE', false, 'Bakı', '${phone}');`,
  );
  await page.context().clearCookies();
  const auth = await otpLogin(page, phone);
  expect(auth.role).toBe('DEALER');
  await page.addInitScript(
    (user) => window.localStorage.setItem('auth_user', JSON.stringify(user)),
    {
      id: auth.userId,
      email: auth.email,
      firstName: auth.firstName,
      lastName: auth.lastName,
      phone: auth.phone ?? null,
      role: auth.role,
      dealerId: auth.dealerId ?? null,
    },
  );
  return `Order Price Motors ${userId}`;
}

/** Vehicle, price, 7 photos, "Sifarişlə" ticked — stops before publishing. */
async function fillByOrderForm(page: Page, price: string) {
  await page.goto('/dashboard/create');
  await fillVehicleDetailsUpToMedia(page, { price });
  const photos = duplicateListingPhotos(7);
  await page.locator('input[type="file"][accept="image/jpeg,image/png,image/webp"]').setInputFiles(photos);
  await expect(page.locator('#listing-section-photos img')).toHaveCount(7, { timeout: 60000 });
  await expect(page.getByText('Yüklənir…')).toHaveCount(0, { timeout: 60000 });
  await page.getByLabel('Sifarişlə').check();
  const costs = page.locator('#listing-section-order-costs');
  await expect(costs).toBeVisible();
  return costs;
}

async function publish(page: Page) {
  await page.getByRole('button', { name: 'Elan yayımla' }).first().click();
  await expect(page.getByRole('heading', { name: 'Elan yaradıldı' })).toBeVisible({ timeout: 20000 });
  await page.getByRole('button', { name: 'Anladım' }).click();
}

async function publishAndApprove(page: Page) {
  await publish(page);
  const listing = await getMyLatestListing(page, 'dashboard');
  const admin = await adminApi();
  await approveListing(admin, listing.id);
  await admin.dispose();
  return listing;
}

const flat = (s: string | null) => (s ?? '').replace(/[  \s]+/g, ' ').trim();
const visible = (page: Page, testId: string) => page.locator(`[data-testid="${testId}"]:visible`);

test.describe('by-order price — "Qiymət nədən ibarətdir"', () => {
  test.setTimeout(4 * 60 * 1000);

  test('customs included + Bakı təhvili: form preview, listing page, card, edit', async ({ page }) => {
    const company = await signInAsLiveDealer(page);
    const costs = await fillByOrderForm(page, '28200');

    // By-order: no city to pick — the car comes from abroad.
    await expect(page.locator('#listing-section-location')).toHaveCount(0);
    const customsBox = costs.getByRole('checkbox', { name: 'Gömrük qiymətə daxildir' });
    await expect(customsBox).toBeChecked();
    await costs.getByRole('textbox', { name: 'Bakı təhvili (gömrüksüz)' }).fill('12800');
    await costs.getByRole('button', { name: 'USD', exact: true }).click();
    await expect(costs.getByTestId('order-cost-customs-from-delivery')).toHaveText(/Gömrük xərcləri\s*≈ 6[\s ]440 ₼/);
    await costs.screenshot({ path: `${SHOTS}/1-form-included.png` });

    const listing = await publishAndApprove(page);
    const car = await (await page.request.get(`/api/cars/slug/${listing.slug}`)).json();
    expect(car).toMatchObject({ availableByOrder: true, customsIncluded: true, transportIncluded: true, bakuDeliveryPrice: 12800, bakuDeliveryPriceCurrency: 'USD' });
    expect(car.location ?? null).toBeNull();

    // A visitor (not the owner) sees the dealer card with the company name next to the block.
    const visitor = await page.context().browser()!.newPage({ baseURL: test.info().project.use.baseURL });
    await visitor.goto(`/elanlar/${listing.slug}`);
    await expect(visible(visitor, 'order-price-breakdown')).toBeVisible();
    await expect(visitor.getByText(company).first()).toBeVisible();
    await visitor.screenshot({ path: `${SHOTS}/2c-detail-visitor.png` });
    await visitor.close();

    await page.goto(`/elanlar/${listing.slug}`);
    const block = visible(page, 'order-price-breakdown');
    await expect(block).toBeVisible();
    await expect(block.getByText('Qiymət nədən ibarətdir')).toBeVisible();
    expect(flat(await visible(page, 'order-price-delivery').textContent())).toBe('12 800 $≈ 21 760 ₼');
    expect(flat(await visible(page, 'order-price-customs').textContent())).toBe('≈ 6 440 ₼');
    // Simplified 2026-11-04: no "what's included" sentence, no total row — the headline is the total.
    await expect(page.locator('[data-testid="order-price-note"]')).toHaveCount(0);
    await expect(page.locator('[data-testid="order-price-total"]')).toHaveCount(0);
    await expect(page.getByText('Xaricdən gətirilir').first()).toBeVisible();
    await page.screenshot({ path: `${SHOTS}/2-detail-included.png`, fullPage: false });
    await block.screenshot({ path: `${SHOTS}/2b-block-included.png` });

    // The catalog page is cached for a short while — a just-approved listing shows up on a later load.
    const card = page.locator('article').filter({ has: page.locator(`a[href*="${listing.slug}"]`) }).first();
    await expect(async () => {
      await page.goto('/elanlar?sort=createdAt,desc');
      await expect(card).toBeVisible({ timeout: 5000 });
    }).toPass({ timeout: 90000 });
    await expect(card.getByText(/Sifarişlə/).first()).toBeVisible();
    await card.screenshot({ path: `${SHOTS}/3-card.png` });

    // Edit brings the dealer's choice and delivered price back.
    await page.goto(`/dashboard/listings/${listing.id}/edit`);
    const editCosts = page.locator('#listing-section-order-costs');
    await expect(editCosts.getByRole('checkbox', { name: 'Gömrük qiymətə daxildir' })).toBeChecked({ timeout: 30000 });
    await expect(editCosts.getByRole('textbox', { name: 'Bakı təhvili (gömrüksüz)' })).toHaveValue(/12[\s .]?800/);
    await editCosts.screenshot({ path: `${SHOTS}/4-edit-included.png` });
  });

  test('a delivered price above the listing price is refused in the form', async ({ page }) => {
    await signInAsLiveDealer(page);
    const costs = await fillByOrderForm(page, '20000');
    await costs.getByRole('textbox', { name: 'Bakı təhvili (gömrüksüz)' }).fill('30000');
    await costs.getByRole('button', { name: 'AZN', exact: true }).click();
    await expect(costs.getByTestId('order-cost-customs-from-delivery')).toHaveCount(0);
    await page.getByRole('button', { name: 'Elan yayımla' }).first().click();
    await expect(costs.getByText('Bakı təhvili elanın qiymətindən çox ola bilməz.')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Elan yaradıldı' })).toHaveCount(0);
    await costs.screenshot({ path: `${SHOTS}/5-form-above-price.png` });
  });

  test('customs not included: price is Bakı təhvili, buyers see the estimate and the total', async ({ page }) => {
    await signInAsLiveDealer(page);
    const costs = await fillByOrderForm(page, '12800');
    await page.locator('#listing-section-price').getByRole('button', { name: 'USD', exact: true }).click();
    const customsBox = costs.getByRole('checkbox', { name: 'Gömrük qiymətə daxildir' });
    await customsBox.uncheck();
    await expect(costs.getByRole('textbox', { name: 'Bakı təhvili (gömrüksüz)' })).toHaveCount(0);
    await costs.getByRole('radio').first().click();
    // The State Customs Committee calculator answers, or the form says it will be computed later.
    await expect(
      costs.getByTestId('order-cost-customs-amount').or(costs.getByText(/kalkulyatoru hazırda cavab vermir|hesablanır|doldurun/)),
    ).toBeVisible({ timeout: 30000 });
    await costs.screenshot({ path: `${SHOTS}/6-form-not-included.png` });

    const listing = await publishAndApprove(page);
    const car = await (await page.request.get(`/api/cars/slug/${listing.slug}`)).json();
    expect(car).toMatchObject({ availableByOrder: true, customsIncluded: false, transportIncluded: true, priceCurrency: 'USD' });
    expect(car.bakuDeliveryPrice ?? null).toBeNull();

    await page.goto(`/elanlar/${listing.slug}`);
    await expect(visible(page, 'order-price-breakdown')).toBeVisible();
    expect(flat(await visible(page, 'order-price-delivery').textContent())).toBe('12 800 $≈ 21 760 ₼');
    await expect(page.locator('[data-testid="order-price-note"]')).toHaveCount(0);
    // The server computes the estimate after save — once it lands, the customs row shows and the
    // headline price becomes ≈ delivered price + customs (the biggest figure, as on the source).
    await expect(async () => {
      await page.reload();
      await expect(visible(page, 'order-price-customs')).toBeVisible({ timeout: 3000 });
    }).toPass({ timeout: 60000 });
    await expect(page.locator('[data-testid="order-price-total"]')).toHaveCount(0);
    const customs = Number(flat(await visible(page, 'order-price-customs').textContent()).replace(/\D/g, ''));
    expect(customs).toBeGreaterThan(0);
    const dotted = String(21760 + customs).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    await expect(page.getByText(new RegExp(`≈\\s*${dotted.replace('.', '\\.')}\\s*₼`)).filter({ visible: true }).first()).toBeVisible();
    await page.screenshot({ path: `${SHOTS}/7-detail-not-included.png` });
    await visible(page, 'order-price-breakdown').screenshot({ path: `${SHOTS}/7-block-not-included.png` });
  });
});
