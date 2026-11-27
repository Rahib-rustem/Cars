import { expect, test } from '@playwright/test';
import { LEXUS_RX } from '../fixtures/real-listings/listings';
import { adminContext } from '../public/helpers/dealerFlow';
import {
  anonymous,
  fillContact,
  fillDescription,
  fillPriceMileageCity,
  fillVehicle,
  localPhone,
  uploadRealPhotos,
} from '../public/create-listing/real/realFlow';

/**
 * REAL-CRT-004 — the admin panel's "Yeni elan" is the same create flow a user gets (owner rule
 * 2026-11-25): a real 2018 Lexus RX entered through the catalog cascade with its own photos, no
 * salon, contact typed by the admin, a credit rate (an admin-only attribute) — published at once.
 */

test.setTimeout(300_000);

test('REAL-CRT-004 — admin "Yeni elan": 2018 Lexus RX through the shared form, published at once with "Kreditlə — 12% illik"', async ({ browser }) => {
  const { ctx, page } = await adminContext(browser);

  await page.goto('/cars');
  await page.getByRole('button', { name: 'Yeni elan' }).click();
  await expect(page).toHaveURL(/\/cars\/new$/);
  // the salon picker sits above the form; "no salon" = a private seller's listing
  await expect(page.getByLabel('Avtosalon (istəyə görə)')).toBeVisible();

  await fillVehicle(page, LEXUS_RX);
  await uploadRealPhotos(page, LEXUS_RX.photos);
  await fillPriceMileageCity(page, LEXUS_RX);

  await page.getByLabel('Kreditlə').check();
  await page.getByLabel('Kredit faizi (%)').fill('12');

  await fillDescription(page, LEXUS_RX.description);
  const phone = localPhone(601);
  await fillContact(page, 'Kamran Əhmədov', phone);

  await page.getByRole('button', { name: 'Elan yayımla', exact: true }).filter({ visible: true }).first().click();
  await expect(page.getByRole('heading', { name: 'Elan dərc olundu' })).toBeVisible({ timeout: 120_000 });
  await page.getByRole('button', { name: 'Anladım' }).click();
  await expect(page).toHaveURL(/\/cars$/);

  const newest = (await (await page.request.get('/api/admin/cars?size=1&page=0&sort=createdAt,desc')).json()).content[0];
  expect(newest).toMatchObject({ make: 'Lexus', status: 'ACTIVE' });

  // anyone can see it right away, with the admin's credit rate
  const anon = await anonymous();
  const pub = await anon.get(`/api/cars/${newest.id}`);
  expect(pub.status()).toBe(200);
  const car = await pub.json();
  expect(car).toMatchObject({
    make: 'Lexus', year: 2018, price: LEXUS_RX.price, mileage: LEXUS_RX.mileage, color: LEXUS_RX.color,
    location: LEXUS_RX.city, drivetrain: LEXUS_RX.drivetrain, creditAvailable: true, creditRate: 12,
    contactName: 'Kamran Əhmədov',
  });
  // the public API masks the number (shown on request); the admin view has it in full
  expect(car.contactPhone).toMatch(/^\+994•+\d{3}$/);
  const full = await (await page.request.get(`/api/admin/cars/${newest.id}`)).json();
  expect(full.contactPhone).toBe(`+994${phone.slice(1)}`);
  expect(car.generationId).toBeTruthy();
  expect((car.media as unknown[]).length).toBe(LEXUS_RX.photos.length);
  expect((car.extraCodes as string[]).length).toBe(LEXUS_RX.extras.length);
  await anon.dispose();

  const visitor = await (await browser.newContext()).newPage();
  const publicUrl = `${process.env.E2E_PUBLIC_URL ?? 'http://localhost:3000'}/elanlar/${car.slug}`;
  expect((await visitor.goto(publicUrl))?.status()).toBe(200);
  await expect(visitor.locator('body')).toContainText('Kreditlə — 12% illik');
  await expect(visitor.locator('body')).toContainText('dairəvi görüntü kamerası');
  await visitor.context().close();
  await ctx.close();
});
