import { expect, test, type Page } from '@playwright/test';
import { authenticateBuyer } from '../helpers/auth';

/**
 * The screen layer of the catalog check. scripts/verify-catalog-formdata-full.py proves, for every
 * model, that the catalog API our create-listing form calls offers exactly what the source's form
 * offers at each step. This spec proves the other half: the FORM itself shows every option that
 * API returns at each step (none hidden, none invented, nothing auto-picked while there is a
 * choice) — so "the API is identical" really means "the seller sees the same thing".
 *
 * Walked model: Hyundai Palisade, the 2026-10-23 report — 2025 › Offroader / SUV, 5 qapı ›
 * I Restaylinq 2 › Hibrid: the source offers drivetrain Ön AND Tam (snapshot
 * scripts/catalog-verify/snapshots/1/3605.json); the form used to auto-pick "Ön".
 */

const MAKE_ID = '1';
const MODEL_ID = '3605';
const CLEAR = 'Seçimi ləğv et';

type Opt = { id: string; name: string };

async function profile(page: Page, params: Record<string, string>) {
  const qs = new URLSearchParams(params).toString();
  const res = await page.request.get(`/api/vehicle/makes/${MAKE_ID}/models/${MODEL_ID}/profile${qs ? `?${qs}` : ''}`);
  expect(res.ok(), `profile ${qs}`).toBeTruthy();
  return res.json();
}

const section = (page: Page, id: string) => page.locator(`#listing-section-${id}`);

/** The step shows exactly `labels` as its options (one button each), or — when the API offers a
 *  single option — the auto-selected chip of that option. */
async function expectStepOffers(page: Page, id: string, labels: string[]) {
  const s = section(page, id);
  if (labels.length === 1) {
    // a single option is auto-selected; its chip replaces the menu. Fuel/transmission chips show the
    // generic translated type ("Avtomat" for the catalog's "Avtomat (AT)"), so match its first word.
    const word = labels[0].split(/[\s(]/)[0];
    await expect(page.getByRole('button', { name: CLEAR }).filter({ hasText: word }).first()).toBeVisible({ timeout: 15_000 });
    return;
  }
  await expect(s).toBeVisible({ timeout: 15_000 });
  const options = s.getByRole('button').filter({ hasNotText: CLEAR });
  await expect(options).toHaveCount(labels.length, { timeout: 15_000 });
  for (const label of labels) {
    await expect(options.filter({ hasText: label }), `${id}: «${label}»`).toHaveCount(1);
  }
}

async function choose(page: Page, id: string, label: string, offered: number) {
  if (offered === 1) return; // auto-selected (checked by expectStepOffers)
  await section(page, id).getByRole('button').filter({ hasText: label }).first().click();
}

test('create-listing form shows every catalog option at every step — Palisade 2025 hybrid offers Ön and Tam', async ({ page }) => {
  test.setTimeout(120_000);
  await authenticateBuyer(page);
  await page.goto('/elanlar/yarat');
  await page.getByPlaceholder('Marka axtar...').fill('Hyundai');
  await page.getByRole('button', { name: 'Hyundai', exact: true }).click({ timeout: 30_000 });
  await section(page, 'model').getByPlaceholder('Model axtar...').fill('Palisade');
  await section(page, 'model').getByRole('button', { name: 'Palisade', exact: true }).click({ timeout: 30_000 });

  // year
  const years: number[] = (await profile(page, {})).years;
  await expect(section(page, 'year').getByRole('button')).toHaveCount(years.length, { timeout: 15_000 });
  await section(page, 'year').getByRole('button', { name: '2025', exact: true }).click();

  // body
  const p0 = await profile(page, { year: '2025' });
  const bodies: Opt[] = p0.categories;
  await expectStepOffers(page, 'body', bodies.map((c) => c.name));
  const suv = bodies.find((c) => c.name === 'Offroader / SUV, 5 qapı')!;
  expect(suv, 'body Offroader / SUV, 5 qapı offered for 2025').toBeTruthy();
  await choose(page, 'body', suv.name, bodies.length);

  // generation — the card shows "<years>, <name>"
  const p1 = await profile(page, { year: '2025', categoryId: suv.id });
  const gens: { id: string; name: string; yearsLabel?: string }[] = p1.generations;
  const genLabel = (g: { name: string; yearsLabel?: string }) => [g.yearsLabel, g.name].filter(Boolean).join(', ');
  await expectStepOffers(page, 'generation', gens.map(genLabel));
  const restyle2 = gens.find((g) => g.name === 'I Restaylinq 2')!;
  expect(restyle2, 'generation I Restaylinq 2 offered').toBeTruthy();
  await choose(page, 'generation', genLabel(restyle2), gens.length);

  // fuel
  const base = { year: '2025', categoryId: suv.id, generationId: restyle2.id };
  const fuels: Opt[] = (await profile(page, base)).fuelTypes;
  await expectStepOffers(page, 'fuelType', fuels.map((f) => f.name));
  const hybrid = fuels.find((f) => f.name === 'Hibrid')!;
  expect(hybrid, 'fuel Hibrid offered').toBeTruthy();
  await choose(page, 'fuelType', hybrid.name, fuels.length);

  // drivetrain — the reported bug: the source offers Ön AND Tam here
  const gears: Opt[] = (await profile(page, { ...base, fuelTypeId: hybrid.id })).gears;
  expect(gears.map((g) => g.name).sort(), 'catalog API: drivetrains for 2025 Palisade I Restaylinq 2 Hibrid').toEqual(['Tam', 'Ön']);
  await expectStepOffers(page, 'drivetrain', gears.map((g) => g.name));
  const awd = gears.find((g) => g.name === 'Tam')!;
  await choose(page, 'drivetrain', awd.name, gears.length);

  // transmission
  const trans: Opt[] = (await profile(page, { ...base, fuelTypeId: hybrid.id, gearId: awd.id })).transmissions;
  await expectStepOffers(page, 'transmission', trans.map((x) => x.name));
  await choose(page, 'transmission', trans[0].name, trans.length);

  // modification
  const mods: { label: string }[] = (await profile(page, {
    ...base, fuelTypeId: hybrid.id, gearId: awd.id, transmissionId: trans[0].id,
  })).modifications;
  expect(mods.length).toBeGreaterThan(0);
  if (mods.length > 1) {
    await expect(section(page, 'modification').getByRole('button')).toHaveCount(mods.length, { timeout: 15_000 });
    for (const m of mods) {
      await expect(section(page, 'modification').getByRole('button').filter({ hasText: m.label }).first()).toBeVisible();
    }
  }
});
