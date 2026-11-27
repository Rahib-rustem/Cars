import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { authenticateBuyer } from '../helpers/auth';
import { pickFirstOption, publishButton, uniqueMileage, watchCreateCalls } from '../helpers/createListingFlow';
import { ownListing } from '../helpers/listingApi';
import { VALID_PHOTOS, uploadPhotos } from '../../support/media';

/**
 * A model the catalog has no generations for — LISTING-NOCAT-*, docs/flows/create-listing/CASES.md.
 * The form then asks fuel, engine volume, horsepower and gearbox itself (EngineSpecCascade) and
 * requires engine + horsepower (listingFormSchema.validateStep1, !hasCascade).
 *
 * The model is found on the stand's own catalog over the same API the form uses — never a
 * hard-coded name that a catalog sync could give generations to. No such model → the case
 * fails with that reason (a skip would hide it).
 */

interface NoCatalogModel { makeName: string; modelName: string }

async function findModelWithoutGenerations(req: APIRequestContext): Promise<NoCatalogModel> {
  const makes: Array<{ id: string; name: string; modelCount: number }> = await (await req.get('/api/vehicle/makes?limit=200')).json();
  let probes = 0;
  // least-stocked makes first: the big ones are the most completely catalogued
  for (const make of [...makes].sort((a, b) => a.modelCount - b.modelCount)) {
    if (!make.modelCount) continue;
    const models: Array<{ id: string; name: string; series: boolean }> =
      await (await req.get(`/api/vehicle/makes/${make.id}/picker-models`)).json();
    for (const model of models.filter((m) => !m.series)) {
      if (++probes > 150) throw new Error('no model without generations in the first 150 catalog models — see CASES LISTING-NOCAT-001');
      const res = await req.get(`/api/vehicle/makes/${make.id}/models/${encodeURIComponent(model.id)}/profile`);
      if (!res.ok()) continue;
      const profile = await res.json();
      if ((profile.generations?.length ?? 0) === 0 && profile.years?.length > 0 && profile.categories?.length > 0) {
        return { makeName: make.name, modelName: model.name };
      }
    }
  }
  throw new Error('the stand catalog has no model without generations — see CASES LISTING-NOCAT-001');
}

async function chooseVehicle(page: Page, target: NoCatalogModel) {
  await page.getByPlaceholder('Marka axtar...').fill(target.makeName);
  await page.getByRole('button', { name: target.makeName, exact: true }).click({ timeout: 30_000 });
  const modelSection = page.locator('#listing-section-model');
  await modelSection.getByRole('button', { name: target.modelName, exact: true }).first().click({ timeout: 30_000 });
  await pickFirstOption(page, 'year');
  await pickFirstOption(page, 'body');
  await expect(page.locator('#listing-section-engineSpecs')).toBeVisible({ timeout: 15_000 });
  await expect(page.locator('#listing-section-generation')).toHaveCount(0);
}

async function engineAndPower(page: Page) {
  const specs = page.locator('#listing-section-engineSpecs');
  const select = specs.locator('select');
  if (await select.count()) await select.first().selectOption({ index: 1 });
  else await specs.getByPlaceholder('2.0').fill('2.0');
  await specs.getByPlaceholder('150').fill('150');
}

async function restOfTheForm(page: Page) {
  await pickFirstOption(page, 'color');
  if (await page.locator('#listing-section-market').count()) await pickFirstOption(page, 'market');
  const numeric = page.locator('input[inputmode="numeric"]');
  await numeric.nth(0).fill('14000');
  await numeric.nth(1).fill(uniqueMileage());
  await page.locator('#listing-section-location').getByRole('button', { name: 'Şəhər seçin' }).click();
  await page.getByRole('button', { name: 'Bakı', exact: true }).first().click();
  await uploadPhotos(page, VALID_PHOTOS);
  await page.getByLabel('Adınız *').fill('Test Kataloqsuz');
  await page.getByLabel('Mobil nömrə *').fill('0501234580');
}

test.describe('create-listing — model without catalog generations', () => {
  test.setTimeout(180_000);

  test('LISTING-NOCAT-001 — fuel, engine, horsepower and gearbox are asked and stored (engine in cc)', async ({ page }) => {
    await authenticateBuyer(page);
    const target = await findModelWithoutGenerations(page.request);
    await page.goto('/elanlar/yarat');
    await chooseVehicle(page, target);

    const specs = page.locator('#listing-section-engineSpecs');
    await specs.getByRole('button', { name: 'Benzin', exact: true }).click();
    await engineAndPower(page);
    await specs.getByRole('button', { name: 'Avtomat', exact: true }).click();
    await restOfTheForm(page);

    await publishButton(page).click();
    await expect(page.getByRole('heading', { name: 'Elan yaradıldı' })).toBeVisible({ timeout: 20_000 });

    const mine = await (await page.request.get('/api/account/listings?size=1&page=0&sort=createdAt,desc')).json();
    const stored = await ownListing(page.request, mine.content[0].id);
    expect(stored.make).toBe(target.makeName);
    expect(stored.fuelType).toBe('GASOLINE');
    expect(stored.transmission).toBe('AUTOMATIC');
    expect(stored.horsepower).toBe(150);
    expect(stored.engineSize).toBeGreaterThanOrEqual(100); // cc, not litres
    expect(stored.generationId ?? null).toBeNull();
  });

  test('LISTING-NOCAT-002 — engine and horsepower missing: publish is blocked with both messages', async ({ page }) => {
    await authenticateBuyer(page);
    const calls = watchCreateCalls(page);
    const target = await findModelWithoutGenerations(page.request);
    await page.goto('/elanlar/yarat');
    await chooseVehicle(page, target);

    const specs = page.locator('#listing-section-engineSpecs');
    await specs.getByRole('button', { name: 'Benzin', exact: true }).click();
    await specs.getByPlaceholder('150').waitFor();
    // hp and engine untouched — but the gearbox must still be chosen for the rest of the form to open
    test.fail(true, 'BUG LISTING-NOCAT-002 (FLOW §9 #4): choosing the gearbox hides the engine/horsepower block, so their messages have nowhere to show');
    await specs.getByRole('button', { name: 'Avtomat', exact: true }).click();
    await restOfTheForm(page);

    await publishButton(page).click();
    expect(calls.count()).toBe(0);
    await expect(page.getByText('Mühərrikin həcmini seçin.', { exact: true })).toBeVisible();
    await expect(page.getByText('At gücünü daxil edin.', { exact: true })).toBeVisible();
  });
});
