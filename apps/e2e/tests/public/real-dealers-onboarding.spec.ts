import fs from 'node:fs';
import sharp from 'sharp';
import { test, expect, type Page } from '@playwright/test';
import {
  adminApplicationRow, adminApproveListingInQueue, adminApproveSalon, adminContext, invite, listingBadges,
  local, openApplicationForm, openSalonSection, phoneOf, publishDealerListing, replyInInbox, run, sessions, shot,
  surviveDevRestarts, userContext,
} from './helpers/dealerFlow';
import { realDataPath } from './helpers/realBusinessFlow';

/**
 * Six real salons join the platform the way a person does it — two official representatives and a
 * third one, three regular dealers (one of them an importer selling only "Sifarişlə") — with their
 * real names, addresses, opening hours, about texts, logos, covers and listings with real photos,
 * collected from the external listing source in a real browser by scripts/prep-qa-real-dealers.mjs
 * (gitignored output). docs/DEALER_FLOW_DEEP_DIVE.md walks through the same flow step by step.
 *
 * Every step is a person in their own browser: the applicant, the admin, the salon's team and
 * buyers. Covered: application (minimal → rejected with a reason → full re-application), approval
 * with and without "publish now", the owner publishing the salon, a salon edit rejected then
 * approved, listings (regular, new, "Sifarişlə"), a rejected listing edited and approved, team
 * invitations, buyer messages and the salon's replies, statistics, and the public pages — every
 * salon and listing card shows its real photo.
 *
 * Stand: scripts/e2e/stack.sh up. Run: `npm run test:real-dealers --workspace=@cars/e2e`
 * (docs/E2E_STRATEGY.md). Names carry the run's suffix so the spec repeats on the same stand;
 * QA_EXACT_NAMES=1 keeps the real salon names (for one clean population of an empty stand).
 */
interface SourceListing {
  make: string; model: string; year: number; mileage: number; price: number; photos: string[]; byOrder: boolean;
  /** The source's own model name when the form offers it only as its group (AMG GT 43 4MATIC+ → AMG GT). */
  sourceModel?: string;
}
interface SourceDealer {
  key: string; official: boolean; makes: string[]; applicant: string; companyName: string; address: string | null;
  hours: string | null; about: string | null; logo: string | null; covers: string[]; listings: SourceListing[];
}

const MANIFEST = realDataPath('scripts/data/qa-real-dealers/manifest.json', process.env.QA_REAL_DEALERS_MANIFEST);
const exactNames = process.env.QA_EXACT_NAMES === '1';
/**
 * A phone screenshot of one of Drive Train's real photos: the photo as a phone shows it, full width
 * on a black 1080×1920 screen. The source's own screenshots are all under the 640 px minimum, so
 * the size rule refuses them before the screenshot check ever runs (2026-11-16).
 */
async function phoneScreenshotOf(photo: string): Promise<string> {
  const out = test.info().outputPath('phone-screenshot.jpg');
  const shown = await sharp(photo).resize({ width: 1080 }).toBuffer();
  await sharp({ create: { width: 1080, height: 1920, channels: 3, background: '#000000' } })
    .composite([{ input: shown, gravity: 'center' }])
    .jpeg({ quality: 90 })
    .toFile(out);
  return out;
}

/** What happens to each salon's application — every decision path is taken by someone. */
const PLAN: Record<string, { rejectFirst: boolean; publishNow: boolean; services: string[]; website?: string }> = {
  geely: { rejectFirst: false, publishNow: true, services: ['Kreditlə satış', 'Trade-in', 'Zəmanət', 'Test sürüşü'] },
  mitsubishi: { rejectFirst: true, publishNow: false, services: ['Kreditlə satış', 'Zəmanət'] },
  kia: { rejectFirst: false, publishNow: false, services: ['Kreditlə satış', 'Trade-in', 'Zəmanət'] },
  salam: { rejectFirst: false, publishNow: true, services: ['Kreditlə satış', 'Trade-in'] },
  lider: { rejectFirst: true, publishNow: false, services: [] },
  drivetrain: { rejectFirst: false, publishNow: false, services: ['Kreditlə satış'] },
};

/** The source's "Hər gün: 09:00–19:00" / "Bazar ertəsi–Şənbə: 09:00–20:00; Bazar: …" → our picker. */
function parseHours(text: string | null): { dayFrom: number; dayTo: number; from: string; to: string } | null {
  const time = text?.match(/(\d{2}:\d{2})\s*[–-]\s*(\d{2}:\d{2})/);
  if (!time) return null;
  const weekdaysToSaturday = /Bazar ertəsi\s*[–-]\s*Şənbə/.test(text!);
  return { dayFrom: 0, dayTo: weekdaysToSaturday ? 5 : 6, from: time[1], to: time[2] };
}

/** First sentence of the about text, cut to a short line — the application's "Qısa təsvir". */
function tagline(about: string | null): string {
  const first = (about ?? '').split(/(?<=[.!])\s/)[0];
  return first.length <= 80 ? first : `${first.slice(0, first.lastIndexOf(' ', 77))}…`;
}

// a missing control fails in a minute instead of hanging until the 30-minute step timeout; a page
// may take minutes on its first visit — the stand runs `next dev`, which compiles each route then
test.use({ actionTimeout: 60_000, navigationTimeout: 300_000 });

test.describe.serial('six real salons join the platform as real users', () => {
  // CI has no source data and reports "skipped"; locally a missing set must fail, never skip quietly
  if (!fs.existsSync(MANIFEST) && !process.env.CI) {
    throw new Error(`real salon set not found at ${MANIFEST} — run: node scripts/prep-qa-real-dealers.mjs`);
  }
  test.skip(!fs.existsSync(MANIFEST), 'real salon set not collected (node scripts/prep-qa-real-dealers.mjs)');
  test.setTimeout(30 * 60_000);

  let dealers: SourceDealer[] = [];
  const owner: Record<string, string> = {};
  const nameOf: Record<string, string> = {};
  const listingIds: Record<string, number[]> = {};
  const byKey = (key: string) => dealers.find((d) => d.key === key)!;

  test.beforeAll(() => {
    dealers = JSON.parse(fs.readFileSync(MANIFEST, 'utf8')).dealers;
    dealers.forEach((d, i) => {
      owner[d.key] = phoneOf(100 + i);
      nameOf[d.key] = exactNames ? d.companyName : `${d.companyName} ${run}`;
    });
  });

  async function pickOfficialMakes(page: Page, makes: string[]) {
    await page.getByLabel('Rəsmi nümayəndəyəm (Distributor)').check();
    // a re-application opens with the rejected one's answers — its makes are already chosen
    const picker = page.locator('div').filter({ has: page.getByText('Rəsmi təmsil etdiyiniz markalar') }).last();
    for (const make of makes) {
      if (await picker.getByText(make, { exact: true }).count()) continue;
      await picker.getByRole('textbox').or(picker.getByRole('combobox')).first().fill(make);
      await page.getByRole('option', { name: make, exact: true }).or(page.getByRole('button', { name: make, exact: true })).first().click();
    }
  }

  /** The full application: every field the salon has a real value for. */
  async function fillFullApplication(page: Page, d: SourceDealer, i: number) {
    const plan = PLAN[d.key];
    await page.getByLabel(/^Müraciət edən şəxsin adı/).fill(d.applicant);
    if (d.official) await pickOfficialMakes(page, d.makes);
    await page.getByLabel(/^Şirkət adı/).fill(nameOf[d.key]);
    // the form offers a tagline to regular dealers only — a distributor is described by its makes
    if (!d.official) await page.getByLabel(/^Qısa təsvir/).fill(tagline(d.about));
    const salonPhone = local(phoneOf(150 + i));
    await page.getByLabel(/^Avtosalonun əlaqə nömrəsi/).fill(salonPhone);
    await page.getByLabel(/^WhatsApp nömrəsi/).fill(salonPhone);
    if (plan.website) await page.getByLabel(/^Veb sayt/).fill(plan.website);
    await page.getByLabel(/^E-poçt/).fill(`${d.key}.${run}@example.com`);
    if (d.address) {
      await page.getByPlaceholder(/Şəhər, küçə|ünvan/i).first().fill(d.address);
      await page.getByRole('button', { name: 'Əlavə et' }).first().click();
    }

    await page.getByRole('button', { name: /Ətraflı/ }).click();
    const hours = parseHours(d.hours);
    if (hours) {
      await page.getByLabel('Başlanğıc günü').selectOption(String(hours.dayFrom));
      await page.getByLabel('Son gün').selectOption(String(hours.dayTo));
      await page.getByLabel('Açılış vaxtı').selectOption(hours.from);
      await page.getByLabel('Bağlanış vaxtı').selectOption(hours.to);
    }
    if (d.about) await page.getByLabel(/^Haqqında/).fill(d.about);
    const files = page.locator('input[type="file"]');
    if (d.logo) await files.nth(0).setInputFiles(d.logo);
    if (d.covers.length) await files.nth(1).setInputFiles(d.covers);
    for (const service of plan.services) await page.getByLabel(service).check();
    await expect(page.getByText('Dəstəklənməyən fayl formatı')).toHaveCount(0);
    await expect(page.getByText('Yüklənir…')).toHaveCount(0, { timeout: 120_000 });
  }

  test('1: every salon applies — two get a minimal first application rejected with a reason, then re-apply in full', async ({ browser }) => {
    const { ctx: actx, page: admin } = await adminContext(browser);
    for (const [i, d] of dealers.entries()) {
      const plan = PLAN[d.key];
      const { ctx, page } = await userContext(browser, owner[d.key]);

      if (plan.rejectFirst) {
        await openApplicationForm(page);
        await page.getByLabel(/^Müraciət edən şəxsin adı/).fill(d.applicant);
        if (d.official) await pickOfficialMakes(page, d.makes);
        await page.getByLabel(/^Şirkət adı/).fill(nameOf[d.key]);
        await page.getByRole('button', { name: 'Müraciəti göndər' }).click();
        await expect(page.getByText('Müraciət göndərilib')).toBeVisible({ timeout: 30_000 });

        const row = await adminApplicationRow(admin, nameOf[d.key]);
        await row.getByTitle('Rədd et').click();
        const reason = 'Ünvan, əlaqə nömrəsi, loqo və salonun şəkilləri yoxdur — tam məlumatla yenidən müraciət edin.';
        const dialog = admin.getByRole('dialog');
        await dialog.getByRole('textbox').fill(reason);
        await dialog.getByRole('button', { name: 'Rədd et' }).last().click();
        await expect(admin.getByRole('row', { name: new RegExp(nameOf[d.key]) })).toHaveCount(0, { timeout: 30_000 });

        await page.reload();
        await expect(page.getByText('Müraciət imtina edildi')).toBeVisible({ timeout: 30_000 });
        await expect(page.getByText(reason)).toBeVisible();
        await shot(page, `1-${d.key}-rejected`);
      }

      await openApplicationForm(page);
      await fillFullApplication(page, d, i);
      await shot(page, `1-${d.key}-full-application`);
      await page.getByRole('button', { name: 'Müraciəti göndər' }).click();
      await expect(page.getByText('Müraciət göndərilib')).toBeVisible({ timeout: 60_000 });

      const sent = await (await page.request.get('/api/dealers/me/business-application')).json();
      expect(sent.officialRequested).toBe(d.official);
      expect(sent.makes).toEqual(d.makes);
      expect(!!sent.logoUrl, 'the real logo reached the application').toBe(!!d.logo);
      expect(sent.coverPhotoUrls?.length ?? 0, 'every real cover reached the application').toBe(d.covers.length);
      if (parseHours(d.hours)) expect(sent.workingHours, 'opening hours').toContain(parseHours(d.hours)!.from);

      const row = await adminApplicationRow(admin, nameOf[d.key]);
      await row.getByTitle('Bax').click();
      const detail = admin.getByRole('dialog');
      for (const make of d.makes) await expect(detail).toContainText(make);
      if (d.address) await expect(detail).toContainText(d.address);
      await shot(admin, `1-${d.key}-admin-detail`);
      if (plan.publishNow) await detail.getByLabel('Təsdiqlə və dərhal yayımla').check();
      await detail.getByRole('button', { name: /^Təsdiqlə$/ }).click();
      await expect(admin.getByRole('row', { name: new RegExp(nameOf[d.key]) })).toHaveCount(0, { timeout: 30_000 });

      // the page's own load failures land in the console — surface them if the status never shows
      const loadErrors: string[] = [];
      page.on('console', (m) => { if (m.type() === 'error') loadErrors.push(m.text()); });
      await page.reload();
      await expect(page.getByText(/Müraciətiniz təsdiqləndi|Siz artıq biznes hesabına sahibsiniz/), loadErrors.join('\n'))
        .toBeVisible({ timeout: 30_000 });
      const salon = await (await page.request.get('/api/dealers/me/salon')).json();
      expect(salon.salonStatus, `${d.key}: publish now or wait for the owner`).toBe(plan.publishNow ? 'ACTIVE' : 'READY');
      await ctx.close();
    }
    await actx.close();
  });

  test('2: the owners whose salon was approved without "publish now" put it online themselves', async ({ browser }) => {
    for (const d of dealers.filter((x) => !PLAN[x.key].publishNow)) {
      const { ctx, page } = await userContext(browser, owner[d.key]);
      await page.goto('/dashboard/verification');
      await page.getByRole('button', { name: 'Aktiv et' }).first().click({ timeout: 60_000 });
      await expect(page.getByRole('button', { name: 'Deaktiv et' })).toBeVisible({ timeout: 30_000 });
      const salon = await (await page.request.get('/api/dealers/me/salon')).json();
      expect(salon.salonStatus).toBe('ACTIVE');
      expect(salon.published.logoUrl, `${d.key}: the real logo from the application`).toBeTruthy();
      await shot(page, `2-${d.key}-live`);
      await ctx.close();
    }
  });

  test('3: a salon edit — the admin rejects a thin "about", the owner rewrites it, the admin approves', async ({ browser }) => {
    const kia = byKey('kia');
    const o = await userContext(browser, owner.kia);
    // a visitor opens the salon page first, so the old text sits in the page cache
    const { slug } = await (await o.page.request.get('/api/dealers/me/salon')).json();
    const visitor = await browser.newContext({ storageState: { cookies: [], origins: [] } });
    const v = surviveDevRestarts(await visitor.newPage());
    await v.goto(`/avtosalonlar/${slug}`, { waitUntil: 'domcontentloaded' });
    await expect(v.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 120_000 });
    await o.page.goto('/dashboard/verification');
    await expect(o.page.getByLabel(/^Şirkət adı/)).toBeVisible({ timeout: 60_000 });
    await openSalonSection(o.page, '^Haqqında', o.page.getByLabel(/^Haqqında/));
    await o.page.getByLabel(/^Haqqında/).first().fill('Kia satışı.');
    await o.page.getByRole('button', { name: /Təsdiqə göndər/ }).click();
    await expect.poll(async () => (await (await o.page.request.get('/api/dealers/me/salon')).json()).profileChangeStatus, { timeout: 30_000 }).toBe('PENDING');

    const { ctx: actx, page: admin } = await adminContext(browser);
    await admin.goto('/avtosalonlar');
    await admin.getByRole('row', { name: new RegExp(nameOf.kia) }).getByTitle('Baxış').click();
    await admin.getByRole('dialog').first().getByRole('button', { name: 'Rədd et' }).first().click();
    const reject = admin.getByRole('dialog').filter({ hasText: 'İmtina səbəbi' });
    const reason = 'Haqqında bölməsi çox qısadır — salon, xidmətlər və zəmanət barədə ətraflı yazın.';
    await reject.getByRole('textbox').fill(reason);
    await reject.getByRole('button', { name: 'Rədd et' }).last().click();
    await expect(admin.getByRole('dialog')).toHaveCount(0, { timeout: 30_000 });

    await o.page.reload();
    await expect(o.page.getByText(reason).first()).toBeVisible({ timeout: 60_000 });
    await shot(o.page, '3-kia-sees-reject');
    await openSalonSection(o.page, '^Haqqında', o.page.getByLabel(/^Haqqında/));
    const rewritten = `${kia.about} Rəsmi zəmanət, orijinal ehtiyat hissələri və servis.`;
    await o.page.getByLabel(/^Haqqında/).first().fill(rewritten);
    await o.page.getByRole('button', { name: /Təsdiqə göndər/ }).click();
    await expect.poll(async () => (await (await o.page.request.get('/api/dealers/me/salon')).json()).profileChangeStatus, { timeout: 30_000 }).toBe('PENDING');

    await adminApproveSalon(admin, nameOf.kia);
    const salon = await (await o.page.request.get('/api/dealers/me/salon')).json();
    expect(salon.published.description).toBe(rewritten);
    // the approval refreshes the public page at once: the visitor's very next load shows the new text
    // (before 2026-11-16 nothing told the frontend, the cached page served the old one)
    await v.goto(`/avtosalonlar/${slug}`, { waitUntil: 'domcontentloaded' });
    await expect(v.getByText('Rəsmi zəmanət, orijinal ehtiyat hissələri və servis.', { exact: false }).first()).toBeVisible({ timeout: 60_000 });
    await visitor.close();
    await actx.close();
    await o.ctx.close();
  });

  test('4: every salon lists its real cars with real photos; the admin publishes them', async ({ browser }) => {
    for (const d of dealers) {
      const { ctx, page } = await userContext(browser, owner[d.key]);
      listingIds[d.key] = [];
      for (const [i, l] of d.listings.entries()) {
        // Drive Train's first car also gets a real screenshot of a video from the same source salon
        // (black bars): the form must refuse that one while every real photo lands
        const withScreenshot = d.key === 'drivetrain' && i === 0;
        const screenshot = withScreenshot ? await phoneScreenshotOf(l.photos[0]) : null;
        listingIds[d.key].push(await publishDealerListing(page, {
          // the dealer types the source's own model name; a grouped one is found through its group
          make: l.make, model: l.sourceModel ?? l.model, year: l.year, price: l.price, mileage: l.mileage,
          photos: [...l.photos.slice(0, l.byOrder ? 8 : 6), ...(screenshot ? [screenshot] : [])],
          byOrder: l.byOrder,
          screenshotLast: withScreenshot,
          // Salam Avto's studio: white walls at both sides of every car — 2 of 6 photos per listing
          // were refused as screenshots before 2026-11-16. Drive Train has a real video screenshot.
          allPhotosLand: d.key === 'salam',
        }));
      }
      await shot(page, `4-${d.key}-listings`);
      await ctx.close();
    }

    const { ctx: actx, page: admin } = await adminContext(browser);
    // one listing goes back to its salon: the admin's reason, the salon's fix, then publication
    const [returned] = listingIds.salam.slice(-1);
    for (const id of Object.values(listingIds).flat().filter((x) => x !== returned)) await adminApproveListingInQueue(admin, id);

    await admin.goto('/moderation');
    const card = admin.locator('div').filter({ hasText: `#${returned}` }).filter({ has: admin.getByTitle('Rədd et') }).last();
    await expect(card).toBeVisible({ timeout: 60_000 });
    await card.getByTitle('Rədd et').click();
    const dialog = admin.getByRole('dialog').filter({ hasText: 'İmtina səbəbi' });
    await dialog.getByLabel('Mesaj növü').selectOption('CUSTOM');
    const reason = 'Qiymət bazar qiymətindən xeyli aşağıdır — düzgün qiyməti yazın.';
    await dialog.getByLabel('Şəxsi mesaj').fill(reason);
    await dialog.getByRole('button', { name: 'Rədd et' }).last().click();
    await expect.poll(async () => (await (await admin.request.get(`/api/admin/cars/${returned}`)).json()).status, { timeout: 30_000 }).toBe('REJECTED');

    const s = await userContext(browser, owner.salam);
    await s.page.goto(`/dashboard/listings/${returned}/edit`);
    const price = s.page.locator('input[inputmode="numeric"]').first();
    await expect(price).toBeVisible({ timeout: 60_000 });
    const fixedPrice = byKey('salam').listings.at(-1)!.price + 1000;
    await price.fill(String(fixedPrice));
    await s.page.getByRole('button', { name: 'Yadda saxla' }).click();
    await expect(s.page.getByRole('heading', { name: 'Elan yeniləndi' })).toBeVisible({ timeout: 30_000 });
    await s.page.getByRole('button', { name: 'Anladım' }).click();
    const edited = await (await s.page.request.get(`/api/cars/${returned}`)).json();
    expect(edited.status).toBe('PENDING_REVIEW');
    expect(Number(edited.price)).toBe(fixedPrice);
    await s.ctx.close();

    await adminApproveListingInQueue(admin, returned);
    await actx.close();

    // Rəsmi on the official makes of the official salons; Sifarişlə where the source sells by order
    const page = surviveDevRestarts(await (await browser.newContext({ storageState: { cookies: [], origins: [] } })).newPage());
    for (const d of dealers) {
      for (const [n, id] of listingIds[d.key].entries()) {
        const badges = await listingBadges(page, id);
        const l = d.listings[n];
        expect(badges.byOrder, `${d.key} ${l.make} ${l.model}: Sifarişlə`).toBe(l.byOrder);
        expect(badges.official, `${d.key} ${l.make} ${l.model}: Rəsmi`).toBe(d.official && d.makes.includes(l.make) && !l.byOrder);
      }
    }
    await page.context().close();
  });

  test('5: salons build their teams — a manager and a seller join Geely, a seller joins Lider', async ({ browser }) => {
    const team: Array<[string, string, 'Menecer' | 'Satıcı']> = [
      ['geely', phoneOf(201), 'Menecer'],
      ['geely', phoneOf(202), 'Satıcı'],
      ['lider', phoneOf(203), 'Satıcı'],
    ];
    for (const [key, phone, role] of team) {
      const o = await userContext(browser, owner[key]);
      await invite(o.page, phone, role);
      await o.ctx.close();
      const m = await userContext(browser, phone);
      await m.page.goto('/devet');
      await expect(m.page.getByText(nameOf[key])).toBeVisible({ timeout: 30_000 });
      await m.page.getByRole('button', { name: 'Qəbul et' }).click();
      await m.page.waitForURL(/\/dashboard/, { timeout: 60_000 });
      sessions.set(phone, await m.ctx.storageState());
      await m.ctx.close();
    }
    const o = await userContext(browser, owner.geely);
    await o.page.goto('/dashboard/team');
    await expect(o.page.locator('[data-testid^="member-"]')).toHaveCount(3, { timeout: 30_000 });
    await shot(o.page, '5-geely-team');
    await o.ctx.close();
  });

  test('6: buyers write to the salons; the salons answer and the buyers read the answers', async ({ browser }) => {
    const geely = byKey('geely');
    const mitsubishi = byKey('mitsubishi');
    const drivetrain = byKey('drivetrain');
    const conversations: Array<{ buyer: string; carId: number; text: string; answerBy: string; answer: string; salon: string }> = [
      { buyer: phoneOf(301), carId: listingIds.geely[0], text: `Salam, ${geely.listings[0].model} üçün kredit şərtləri necədir?`, answerBy: phoneOf(202), answer: '30% ilkin ödənişlə 36 aya qədər kredit mümkündür.', salon: 'geely' },
      { buyer: phoneOf(302), carId: listingIds.geely[1], text: `${geely.listings[1].model} test sürüşü üçün nə vaxt gələ bilərəm?`, answerBy: phoneOf(201), answer: 'Hər gün 10:00-dan 18:00-a qədər gələ bilərsiniz.', salon: 'geely' },
      { buyer: phoneOf(303), carId: listingIds.mitsubishi[mitsubishi.listings.findIndex((l) => l.byOrder) >= 0 ? mitsubishi.listings.findIndex((l) => l.byOrder) : 0], text: 'Sifarişlə gətirilməsi neçə gün çəkir?', answerBy: owner.mitsubishi, answer: 'Təxminən 30–45 gün, gömrük daxil.', salon: 'mitsubishi' },
      { buyer: phoneOf(304), carId: listingIds.drivetrain[1] ?? listingIds.drivetrain[0], text: `${drivetrain.listings[1]?.model ?? drivetrain.listings[0].model} Bakıya çatdırılma qiymətə daxildir?`, answerBy: owner.drivetrain, answer: 'Bəli, çatdırılma və gömrük qiymətə daxildir.', salon: 'drivetrain' },
    ];
    // Live notifications come from the stand's own backend: before 2026-11-16 the page dialled the
    // real dev backend on :8080 (403) and the salon never saw a message arrive without a reload.
    const watcher = await userContext(browser, owner.geely);
    const socketOpened = watcher.page.waitForEvent('websocket', {
      predicate: (ws) => ws.url().includes('/ws/notifications'), timeout: 120_000,
    });
    await watcher.page.goto('/dashboard', { waitUntil: 'domcontentloaded' });
    const socket = await socketOpened;
    expect(new URL(socket.url().replace(/^ws/, 'http')).port, socket.url()).not.toBe('8080');
    const pushed = socket.waitForEvent('framereceived', {
      predicate: (f) => String(f.payload).includes('"notification"') || String(f.payload).includes('"title"'),
      timeout: 120_000,
    });

    for (const c of conversations) {
      const b = await userContext(browser, c.buyer);
      const { slug } = await listingBadges(b.page, c.carId);
      await b.page.goto(`/elanlar/${slug}`, { waitUntil: 'domcontentloaded' });
      const reveal = b.page.waitForResponse((r) => r.url().includes('/contact-phone'), { timeout: 60_000 }).catch(() => null);
      await b.page.getByRole('button', { name: /\+994\s?•+/ }).first().click({ timeout: 120_000 });
      await reveal;
      await b.page.getByRole('button', { name: 'Mesaj', exact: true }).first().click();
      await b.page.getByRole('textbox', { name: 'Mesaj' }).fill(c.text);
      await b.page.getByRole('button', { name: 'Mesajı göndər' }).click();
      await expect(b.page.getByText('Sorğunuz göndərildi!')).toBeVisible({ timeout: 30_000 });
      await b.ctx.close();
    }
    await pushed; // the Geely owner's open page received the first buyer's message live
    await watcher.ctx.close();
    for (const c of conversations) {
      const s = await userContext(browser, c.answerBy);
      await replyInInbox(s.page, new RegExp(c.text.slice(0, 25).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')), c.answer);
      await shot(s.page, `6-${c.salon}-${c.answerBy.slice(-4)}-replied`);
      await s.ctx.close();

      const b = await userContext(browser, c.buyer);
      await b.page.goto('/account/inquiries');
      await b.page.getByRole('button', { name: new RegExp(nameOf[c.salon]) }).first().click({ timeout: 60_000 });
      await expect(b.page.getByRole('log', { name: 'Söhbət' }).getByText(c.answer)).toBeVisible({ timeout: 60_000 });
      await b.ctx.close();
    }
  });

  test('7: the Geely owner sees views, phone reveals and messages in the statistics', async ({ browser }) => {
    const o = await userContext(browser, owner.geely);
    await o.page.goto('/dashboard');
    await expect(o.page.getByTestId('activity-views')).toBeVisible({ timeout: 60_000 });
    const num = async (key: string) => Number((await o.page.getByTestId(`activity-${key}`).innerText()).match(/\d[\d\s]*/g)?.map((x) => x.replace(/\s/g, '')).find((x) => x.length) ?? '0');
    expect(await num('views')).toBeGreaterThanOrEqual(2);
    expect(await num('phoneReveals')).toBeGreaterThanOrEqual(2);
    expect(await num('inquiries')).toBeGreaterThanOrEqual(2);
    await shot(o.page, '7-geely-stats');
    await o.ctx.close();
  });

  test('8: a visitor sees all six salons — every salon page and listing card shows its real photos', async ({ browser }) => {
    const ctx = await browser.newContext({ storageState: { cookies: [], origins: [] } });
    const page = surviveDevRestarts(await ctx.newPage());
    for (const d of dealers) {
      const slug = (await (await page.request.get(`/api/cars/${listingIds[d.key][0]}`)).json()).dealerSlug;
      const res = await page.goto(`/avtosalonlar/${slug}`, { waitUntil: 'domcontentloaded' });
      expect(res?.status()).toBe(200);
      await expect(page.getByRole('heading', { name: nameOf[d.key] }).first()).toBeVisible({ timeout: 60_000 });
      const cards = page.locator('article:not(:has(article))').filter({ has: page.locator('a[href*="/elanlar/"]') });
      await expect(cards).toHaveCount(d.listings.length, { timeout: 60_000 });
      for (let i = 0; i < d.listings.length; i++) {
        const img = cards.nth(i).locator('img').first();
        await img.scrollIntoViewIfNeeded();
        await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0),
          { timeout: 30_000, message: `${d.key}: listing card ${i + 1} shows its photo` }).toBe(true);
      }
      const logo = page.locator(`img[alt*="${d.companyName.split(' ')[0]}"]`).first();
      if (await logo.count()) {
        await expect.poll(() => logo.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0), { timeout: 30_000 }).toBe(true);
      }
      await shot(page, `8-${d.key}-public`);
    }
    // the directory shows 12 salons a page; a visitor finds each one through its search
    for (const d of dealers) {
      await page.goto(`/avtosalonlar?search=${encodeURIComponent(nameOf[d.key])}`, { waitUntil: 'domcontentloaded' });
      await expect(page.getByText(nameOf[d.key]).first()).toBeVisible({ timeout: 60_000 });
    }
    await page.goto('/avtosalonlar', { waitUntil: 'domcontentloaded' });
    await shot(page, '8-salons-list');
    await ctx.close();
  });
});
