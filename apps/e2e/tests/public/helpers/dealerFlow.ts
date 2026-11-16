import fs from 'node:fs';
import path from 'node:path';
import { expect, test, type Browser, type BrowserContext, type Page } from '@playwright/test';
import { authenticateAs } from './realBusinessFlow';

/**
 * Real-browser steps of the dealer flow, shared by dealer-flow-audit.spec.ts and
 * real-dealers-onboarding.spec.ts: an applicant, the admin, a salon's team and its buyers, each in
 * their own browser context, through the same screens a person uses.
 */
export const ADMIN_URL = process.env.E2E_ADMIN_URL ?? 'http://localhost:13001';
const ADMIN_EMAIL = 'e2e-admin@example.com';
const ADMIN_PASSWORD = 'E2eTestPassword123!';
const SHOTS = process.env.E2E_SHOTS_DIR;

/** Each run makes its own phones (and names), so a spec repeats on the same stand without a reset. */
export const run = Date.now().toString().slice(-6);
export const phoneOf = (n: number) => `+99450${String(1200000 + ((Number(run) * 7 + n * 7919) % 7800000)).padStart(7, '0')}`;
export const local = (e164: string) => `0${e164.slice(4)}`;

/** The stand runs `next dev`, which restarts itself near its memory limit (a ~2 s gap where the
 * port refuses). A navigation that meets that gap is retried; any other failure is not. */
function surviveDevRestarts(page: Page): Page {
  for (const method of ['goto', 'reload'] as const) {
    const original = page[method].bind(page) as (...args: unknown[]) => Promise<unknown>;
    (page as unknown as Record<string, unknown>)[method] = async (...args: unknown[]) => {
      for (let attempt = 1; ; attempt++) {
        try {
          return await original(...args);
        } catch (e) {
          if (attempt >= 5 || !String(e).includes('ERR_CONNECTION_REFUSED')) throw e;
          await page.waitForTimeout(3_000);
        }
      }
    };
  }
  return page;
}

export { surviveDevRestarts };

export async function shot(page: Page, name: string) {
  if (!SHOTS) return;
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: path.join(SHOTS, `${name}.png`), fullPage: true });
}

export async function csrf(page: Page): Promise<Record<string, string>> {
  const res = await page.request.get('/api/auth/csrf');
  const { headerName, token } = await res.json();
  return { [headerName]: token };
}

export async function adminContext(browser: Browser): Promise<{ ctx: BrowserContext; page: Page }> {
  const ctx = await browser.newContext({ baseURL: ADMIN_URL, storageState: { cookies: [], origins: [] } });
  const page = surviveDevRestarts(await ctx.newPage());
  const headers = await csrf(page);
  const { registrationAllowed } = await (await page.request.get('/api/auth/admin/setup-status')).json();
  const res = registrationAllowed
    ? await page.request.post('/api/auth/admin/register', {
        headers,
        data: { firstName: 'E2E', lastName: 'Admin', email: ADMIN_EMAIL, password: ADMIN_PASSWORD, phone: phoneOf(99) },
      })
    : await page.request.post('/api/auth/login', { headers, data: { email: ADMIN_EMAIL, password: ADMIN_PASSWORD } });
  if (!res.ok()) throw new Error(`admin session failed (${res.status()}): ${await res.text()}`);
  return { ctx, page };
}

type SavedState = Awaited<ReturnType<BrowserContext['storageState']>>;
/** One OTP sign-in per person per run (the backend allows 3 codes per number per 10 minutes);
 * later steps reopen the saved session. */
export const sessions = new Map<string, SavedState>();

export async function userContext(browser: Browser, phone: string): Promise<{ ctx: BrowserContext; page: Page }> {
  const saved = sessions.get(phone);
  const ctx = await browser.newContext({ storageState: saved ?? { cookies: [], origins: [] } });
  const page = surviveDevRestarts(await ctx.newPage());
  if (saved) {
    const me = await page.request.get('/api/auth/me');
    if (me.ok()) {
      // keep the client's cached role in step with the server (BUYER → DEALER after approval)
      const user = await me.json();
      await page.addInitScript((u) => window.localStorage.setItem('auth_user', JSON.stringify(u)), {
        id: user.id ?? user.userId, email: user.email, firstName: user.firstName, lastName: user.lastName,
        phone: user.phone, role: user.role, dealerId: user.dealerId ?? null,
      });
      return { ctx, page };
    }
  }
  await authenticateAs(page, phone);
  sessions.set(phone, await ctx.storageState());
  return { ctx, page };
}

export async function openApplicationForm(page: Page) {
  await page.goto('/avtosalonlar/qosul');
  await expect(page.getByLabel(/^Müraciət edən şəxsin adı/)).toBeVisible({ timeout: 60_000 });
}

/** The admin queue row of a pending application, found by company name. */
export async function adminApplicationRow(admin: Page, companyName: string) {
  await admin.goto('/business-applications');
  const row = admin.getByRole('row', { name: new RegExp(companyName) });
  await expect(row).toBeVisible({ timeout: 30_000 });
  return row;
}


/** Same cascade as helpers/createListingFlow.ts, but for any make/model and the real photo set. */
/** Picks `preferred` when given (searching long lists); with `strict` a missing option fails the
 * step instead of silently taking the first one — a wrong model makes the listing a different car. */
export async function pickFirst(page: Page, sectionId: string, preferred?: string, strict = false) {
  const section = page.locator(`#listing-section-${sectionId}`);
  await section.first().waitFor({ state: 'visible', timeout: 20_000 });
  const chosen = section.getByRole('button', { name: 'Seçimi ləğv et' });
  const options = section.locator('button').filter({ hasNotText: 'Seçimi ləğv et' });
  await expect(chosen.or(options.first())).toBeVisible({ timeout: 20_000 });
  if (await chosen.count()) return;
  if (preferred) {
    const wanted = section.getByRole('button', { name: preferred, exact: true });
    if (await wanted.count()) { await wanted.first().click(); return; }
    // long lists (models) show the popular part; the rest is reached through the section's search
    const search = section.locator('input');
    if (await search.count()) {
      await search.first().fill(preferred);
      try {
        await wanted.first().click({ timeout: 20_000 });
        return;
      } catch (e) {
        if (strict) throw new Error(`${sectionId}: "${preferred}" is not offered`, { cause: e });
        await search.first().fill('');
      }
    } else if (strict) {
      throw new Error(`${sectionId}: "${preferred}" is not offered`);
    }
  }
  if ((await options.count()) === 1) {
    try { await expect(chosen).toBeVisible({ timeout: 3000 }); return; } catch { /* pick it ourselves */ }
  }
  await options.first().click();
}

interface CatalogModel { name: string }
interface CatalogMake { name: string; models?: CatalogModel[]; modelGroups?: Array<{ name: string | null; models?: CatalogModel[] }> }
let catalogMakes: CatalogMake[] | null = null;

/** The model as the form offers it: a model inside a named group (BMW "320" in "3-series") is
 * picked as its group. Before 2026-11-15 an unknown name silently took the first model listed. */
export function formModelName(make: string, model: string): string {
  catalogMakes ??= JSON.parse(fs.readFileSync(path.resolve(__dirname, '../../../../../backend/src/main/resources/data/vehicle-catalog.json'), 'utf8')).makes as CatalogMake[];
  const mk = catalogMakes.find((m) => m.name.toLowerCase() === make.toLowerCase());
  const group = mk?.modelGroups?.find((g) => g.name && g.models?.some((m) => m.name === model));
  return group?.name ?? model;
}

export interface DealerListing {
  make: string; model: string; year?: number; photos: string[]; price: number; mileage: number; byOrder?: boolean;
  /** Every photo must land — set for photos known to be real camera shots (no screenshot among them). */
  allPhotosLand?: boolean;
  /** The last photo is a real screenshot: it alone must be refused as one, every other photo lands. */
  screenshotLast?: boolean;
}

/** A dealer publishes a listing through the real form with real photos; returns its id. */
export async function publishDealerListing(page: Page, l: DealerListing): Promise<number> {
  await page.goto('/dashboard/create');
  await page.getByPlaceholder('Marka axtar...').fill(l.make);
  await page.getByRole('button', { name: l.make, exact: true }).click({ timeout: 30_000 });
  const group = formModelName(l.make, l.model);
  if (group !== l.model) {
    // the form offers a grouped model only as its group; the dealer types the car's own model name
    // and the search finds the group through it (before 2026-11-16 «C 300» found nothing)
    const section = page.locator('#listing-section-model');
    await section.locator('input').first().fill(l.model);
    const chip = section.getByRole('button', { name: group }).filter({ hasText: 'bu qrupdadır' });
    await expect(chip.first(), `${l.make} «${l.model}» should find «${group}»`).toBeVisible({ timeout: 30_000 });
    await chip.first().click();
  } else {
    await pickFirst(page, 'model', group, true);
  }
  await pickFirst(page, 'year', l.year ? String(l.year) : undefined);
  for (const step of ['body', 'generation', 'fuelType', 'drivetrain', 'transmission']) await pickFirst(page, step);
  const mod = page.locator('#listing-section-modification');
  try { await mod.first().waitFor({ state: 'attached', timeout: 5000 }); await pickFirst(page, 'modification'); } catch { /* no modification step */ }
  await pickFirst(page, 'color');
  await pickFirst(page, 'market');
  const numeric = page.locator('input[inputmode="numeric"]');
  await numeric.nth(0).fill(String(l.price));
  await numeric.nth(1).fill(String(l.mileage || 1));
  await page.locator('#listing-section-location').getByRole('button', { name: 'Şəhər seçin' }).click();
  await page.getByRole('button', { name: 'Bakı', exact: true }).first().click({ timeout: 30_000 });
  await page.locator('input[type="file"][accept="image/jpeg,image/png,image/webp"]').setInputFiles(l.photos);
  // Every photo either lands on the form or is refused by the form's own quality check with its
  // message. A refusal is a finding, not noise: it is written to the report (the screenshot check
  // refuses real showroom photos — white ceiling and floor read as letterbox bars, 2026-11-15).
  const photos = page.locator('#listing-section-photos img');
  const refusals = page.getByText(/Skrinşot və ekran şəkilləri qəbul edilmir|Şəkil çox bulanıqdır|Çərçivəli və ya bəzəkli şəkillər qəbul edilmir|Şəkil çox kiçik və ya çox böyükdür/);
  // settled = nothing uploading and the count unchanged across two looks (one message may stand
  // for several refused photos, so refusals are not counted one by one)
  let last = -1;
  await expect.poll(async () => {
    const uploading = await page.getByText('Yüklənir…').count();
    const now = await photos.count();
    const settled = uploading === 0 && now === last && (now === l.photos.length || (await refusals.count()) > 0);
    last = now;
    return settled;
  }, { timeout: 120_000, intervals: [2_000] }).toBe(true);
  const landed = await photos.count();
  if (landed < l.photos.length) {
    const why = (await refusals.allInnerTexts()).join('; ');
    test.info().annotations.push({ type: 'photo refused by the form', description: `${l.make} ${l.model}: ${l.photos.length - landed} of ${l.photos.length} — ${why}` });
    console.warn(`[photos] ${l.make} ${l.model}: ${landed}/${l.photos.length} landed — ${why}`);
  }
  expect(landed, `${l.make} ${l.model}: the form needs at least 3 photos`).toBeGreaterThanOrEqual(3);
  if (l.screenshotLast) {
    expect(landed, `${l.make} ${l.model}: only the screenshot is refused`).toBe(l.photos.length - 1);
    await expect(page.getByText('Skrinşot və ekran şəkilləri qəbul edilmir').first()).toBeVisible();
  }
  if (l.allPhotosLand) {
    // real showroom shots (white walls, ceiling, floor) — refused as screenshots before 2026-11-16
    expect(landed, `${l.make} ${l.model}: real photos refused — ${(await refusals.allInnerTexts()).join('; ')}`).toBe(l.photos.length);
  }
  await expect(page.getByText('Yüklənir…')).toHaveCount(0, { timeout: 120_000 });
  const order = page.getByLabel('Sifarişlə');
  await expect(order).toBeVisible({ timeout: 20_000 });
  if (l.byOrder) await order.check();
  await page.getByRole('button', { name: 'Elan yayımla' }).first().click();
  await expect(page.getByRole('heading', { name: 'Elan yaradıldı' })).toBeVisible({ timeout: 60_000 });
  await page.getByRole('button', { name: 'Anladım' }).click();
  const mine = await (await page.request.get('/api/dashboard/listings?size=1&page=0&sort=createdAt,desc')).json();
  return mine.content[0].id;
}

/** The admin publishes a listing from the real moderation queue (card view, the default). */
export async function adminApproveListingInQueue(admin: Page, id: number) {
  await admin.goto('/moderation');
  // exactly this id: a plain `#1` also matched the rows of #10…#17 (2026-11-16)
  const exactId = new RegExp(`#${id}(?!\\d)`);
  const card = admin.locator('div').filter({ hasText: exactId }).filter({ has: admin.getByTitle('Təsdiqlə') }).last();
  await expect(card).toBeVisible({ timeout: 60_000 });
  await card.getByTitle('Təsdiqlə').click();
  const confirm = admin.getByRole('dialog');
  await expect(confirm).toBeVisible();
  await confirm.getByRole('button', { name: 'Təsdiqlə' }).click();
  await expect(admin.locator('div').filter({ hasText: exactId }).filter({ has: admin.getByTitle('Təsdiqlə') })).toHaveCount(0, { timeout: 30_000 });
  await expect.poll(async () => (await (await admin.request.get(`/api/admin/cars/${id}`)).json()).status, { timeout: 30_000 }).toBe('ACTIVE');
}

/** The salon form's sections are collapsible cards — open one by its title (no-op if open). */
export async function openSalonSection(page: Page, title: string, probe: ReturnType<Page['locator']>) {
  if (await probe.count()) return;
  await page.getByRole('button', { name: new RegExp(title) }).first().click();
  await expect(probe.first()).toBeAttached({ timeout: 30_000 });
}

/** The admin approves a salon's pending profile from the review modal (+ its confirmation). */
export async function adminApproveSalon(admin: Page, companyName: string) {
  await admin.goto('/avtosalonlar');
  await admin.getByRole('row', { name: new RegExp(companyName) }).getByTitle('Baxış').click();
  const review = admin.getByRole('dialog').first();
  await expect(review).toBeVisible({ timeout: 30_000 });
  await review.getByRole('button', { name: /Dəyişikliyi təsdiq et|^Təsdiqlə$/ }).click();
  const confirm = admin.getByRole('dialog').filter({ hasText: 'Salon profilini təsdiqləmək' });
  await expect(confirm, 'the confirmation talks about the salon, not "this listing"').toBeVisible();
  await confirm.getByRole('button', { name: 'Təsdiqlə' }).click();
  await expect(admin.getByRole('dialog')).toHaveCount(0, { timeout: 30_000 });
}

/** Open a conversation, wait for its thread, send a reply and wait until the thread shows it. */
export async function replyInInbox(page: Page, buyerText: RegExp, reply: string) {
  await page.goto('/dashboard/inquiries');
  await page.getByRole('button', { name: buyerText }).first().click({ timeout: 60_000 });
  const thread = page.getByRole('log', { name: 'Söhbət' });
  await expect(thread.getByText(buyerText).first()).toBeVisible({ timeout: 60_000 });
  const composer = page.getByPlaceholder('Mesajınızı yazın…');
  await composer.fill(reply);
  await page.getByRole('button', { name: /Göndər/ }).click();
  await expect(composer).toHaveValue('', { timeout: 30_000 });
  await expect(thread.getByText(reply)).toBeVisible({ timeout: 30_000 });
}

export async function listingBadges(page: Page, id: number): Promise<{ official: boolean; showroom: boolean; byOrder: boolean; slug: string }> {
  const car = await (await page.request.get(`/api/cars/${id}`)).json();
  return { official: !!car.isOfficial, showroom: !!car.hasShowroom, byOrder: !!car.availableByOrder, slug: car.slug };
}

/** The owner invites someone by phone from the team page, as Menecer or Satıcı. */
export async function invite(page: Page, phone: string, role: 'Menecer' | 'Satıcı') {
  await page.goto('/dashboard/team');
  await page.getByLabel('Telefon nömrəsi').fill(local(phone));
  await page.getByRole('radio', { name: new RegExp(role) }).check();
  await page.getByRole('button', { name: 'Dəvət göndər' }).click();
  await expect(page.locator('[data-testid^="invitation-"]').filter({ hasText: phone })).toBeVisible({ timeout: 30_000 });
}
