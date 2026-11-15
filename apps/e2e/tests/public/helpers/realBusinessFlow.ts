import { randomInt } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { expect, type Page } from '@playwright/test';

const BUSINESS_SHOT_DIR = path.resolve(__dirname, '../../../test-results/business-process');

/** Full-page evidence for the production business-process review. Gitignored under test-results. */
export async function captureBusinessStep(page: Page, name: string): Promise<void> {
  fs.mkdirSync(BUSINESS_SHOT_DIR, { recursive: true });
  await page.screenshot({
    path: path.join(BUSINESS_SHOT_DIR, `${name}.png`),
    fullPage: true,
  });
}

/** Valid AZ prefix 050 + 123… so the login field looks like 050 123 XX XX (not a live
 * subscriber). Not Date.now()%10000 — that repeats every 10s and re-logins an
 * already-approved DEALER, which hides "Müraciəti göndər". */
export function localTestPhone(): string {
  return `050123${String(randomInt(0, 10_000)).padStart(4, '0')}`;
}

export function toE164(local: string): string {
  return local.replace(/^0/, '+994');
}

/** +994123… — never a real AZ operator prefix (050/051/055/070/077/099), so accidental real
 * SMS sends are impossible even if OTP_EXPOSE_CODE were ever off. Per standing safety rule. */
export function testPhone(seed: string): string {
  const digits = Array.from(seed).reduce((acc, c) => (acc * 31 + c.charCodeAt(0)) % 900000, 0) + 100000;
  return `+994123${digits}`;
}

export interface RealListing {
  make: string;
  model: string;
  year: number;
  mileage: number;
  price: number;
  photos: string[];
  availableByOrder: boolean;
}

export interface RealCompany {
  companyName: string;
  city: string;
  address: string;
  logo: string;
  cover: string;
  listings: RealListing[];
}

export interface RealDataManifest {
  showroom: RealCompany;
  importer: RealCompany;
}

/** The real source data is gitignored, so a worktree checkout has none of it — fall back to the
 * main checkout's copy (everything before `/.claude/worktrees/`) instead of finding nothing. */
export function realDataPath(relative: string, envOverride?: string): string {
  if (envOverride) return envOverride;
  const repoRoot = path.resolve(__dirname, '../../../../..');
  const here = path.join(repoRoot, relative);
  if (fs.existsSync(here)) return here;
  const marker = `${path.sep}.claude${path.sep}worktrees${path.sep}`;
  const cut = repoRoot.indexOf(marker);
  if (cut >= 0) {
    const main = path.join(repoRoot.slice(0, cut), relative);
    if (fs.existsSync(main)) return main;
  }
  return here;
}

function manifestPath(): string {
  return realDataPath('scripts/data/qa-real-photos/manifest.json', process.env.QA_REAL_DATA_MANIFEST);
}

/** True when the real photo set is there. CI never runs prep-qa-real-photos.py, so there the
 * file reports "skipped". Locally a missing set is an error, not a skip: 2026-11-15 a worktree
 * run skipped all 16 audit cases without a word and nearly passed for a green run. */
export function manifestExists(): boolean {
  const p = manifestPath();
  if (fs.existsSync(p)) return true;
  if (process.env.CI) return false;
  throw new Error(`Real-data manifest not found at ${p}. Run: python3 scripts/prep-qa-real-photos.py`);
}

export function loadManifest(): RealDataManifest {
  const p = manifestPath();
  if (!fs.existsSync(p)) {
    throw new Error(
      `Real-data manifest not found at ${p}. Run: python3 scripts/prep-qa-real-photos.py`,
    );
  }
  return JSON.parse(fs.readFileSync(p, 'utf-8'));
}

async function csrfHeaders(page: Page): Promise<Record<string, string>> {
  const res = await page.request.get('/api/auth/csrf');
  const { headerName, token } = await res.json();
  return { [headerName]: token };
}

/** Real OTP flow (not the admin-bypass) — same mechanics as helpers/auth.ts's authenticateBuyer
 * but with a caller-chosen phone, so each business identity gets its own stable number. */
export async function authenticateAs(page: Page, phone: string): Promise<void> {
  let lastError = '';
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const sendRes = await page.request.post('/api/auth/otp/send', {
      headers: await csrfHeaders(page),
      data: { phone },
    });
    if (!sendRes.ok()) {
      lastError = `OTP send failed (${sendRes.status()}): ${await sendRes.text()}`;
      if (sendRes.status() >= 500) continue;
      throw new Error(lastError);
    }
    const { code } = await sendRes.json();
    if (!code) throw new Error('OTP send did not echo a code — backend needs OTP_EXPOSE_CODE=true.');

    const verifyRes = await page.request.post('/api/auth/otp/verify', {
      headers: await csrfHeaders(page),
      data: { phone, code },
    });
    if (!verifyRes.ok()) {
      lastError = `OTP verify failed (${verifyRes.status()}): ${await verifyRes.text()}`;
      if (verifyRes.status() >= 500) continue;
      throw new Error(lastError);
    }
    const auth = await verifyRes.json();

    await page.addInitScript(
      ({ key, user }) => {
        const existing = window.localStorage.getItem(key);
        if (existing) {
          try {
            const parsed = JSON.parse(existing) as { role?: string };
            // Admin approval promotes BUYER → DEALER in this same browser context.
            // Re-seeding the original OTP user on every navigation would send AuthGuard
            // back to the public homepage from /dashboard/*.
            if (parsed?.role === 'DEALER') return;
          } catch {
            /* fall through and seed */
          }
        }
        window.localStorage.setItem(key, JSON.stringify(user));
      },
      {
        key: 'auth_user',
        user: {
          id: auth.userId, email: auth.email, firstName: auth.firstName, lastName: auth.lastName,
          phone: auth.phone ?? null, role: auth.role, dealerId: auth.dealerId ?? null,
        },
      },
    );

    // The session cookies set just now via page.request don't reliably show up to Next.js
    // middleware on the very first real browser navigation in a fresh context (observed: a
    // guarded route's first-ever goto() bounces to /login even though the cookies are already
    // in the context jar; a second goto() to the same guarded route succeeds). A cheap warm-up
    // navigation on a public page absorbs that one-time hiccup before the caller hits anything
    // auth-guarded.
    await page.goto('/', { waitUntil: 'domcontentloaded', timeout: 60000 });
    return;
  }
  throw new Error(lastError || 'OTP authenticate failed after retries');
}

/** OTP-login a buyer who does not already have a dealer account or application, so the
 * business form is still unlocked. Retries on the tiny 050123XXXX collision space. */
export async function authenticateFreshBuyer(page: Page): Promise<{ local: string; e164: string }> {
  for (let attempt = 0; attempt < 12; attempt += 1) {
    const local = localTestPhone();
    const phone = toE164(local);
    await authenticateAs(page, phone);
    const meRes = await page.request.get('/api/auth/me');
    if (!meRes.ok()) {
      throw new Error(`auth/me failed (${meRes.status()}): ${await meRes.text()}`);
    }
    const me = await meRes.json() as { role?: string };
    if (me.role === 'DEALER') continue;
    const appRes = await page.request.get('/api/dealers/me/business-application');
    if (appRes.status() === 204) return { local, e164: phone };
    if (appRes.ok()) continue;
    throw new Error(`business-application GET failed (${appRes.status()}): ${await appRes.text()}`);
  }
  throw new Error('Could not allocate a fresh buyer phone after 12 attempts');
}

export interface ApplicationInput {
  companyName: string;
  /** Single "Ad Soyad" field. Defaults to a stable test name. */
  applicantName?: string;
  taxId?: string;
  tagline?: string;
  makes?: string[];
  official?: boolean;
  /** Public salon contact number (buyer-facing) — distinct from the applicant's own account phone. */
  phone?: string;
  whatsapp?: string;
  /** Optional salon profile — in the "Avtosalon məlumatları" section. */
  address?: string;
  city?: string;
  about?: string;
  offersFinancing?: boolean;
  /** @deprecated v1 fields — ignored by the v2 form, kept so old call sites still type-check. */
  type?: 'SHOWROOM' | 'IMPORTER';
  operatesSalon?: boolean;
  notes?: string;
  firstName?: string;
  lastName?: string;
  email?: string;
}

/** Drives the real /avtosalonlar/qosul form end to end (short v2 form: activity select,
 * applicant name, company name, optional VÖEN/subtitle/WhatsApp, official checkbox + makes)
 * and submits. Assumes an already-authenticated buyer session. */
export async function submitBusinessApplication(page: Page, input: ApplicationInput): Promise<void> {
  await page.goto('/avtosalonlar/qosul');
  // The form only appears after GET /business-application — wait for a real field, not the title.
  await expect(page.getByLabel(/^Müraciət edən şəxsin adı/)).toBeVisible({ timeout: 30000 });
  await expect(page.getByRole('button', { name: 'Müraciəti göndər' })).toBeVisible({ timeout: 15000 });

  const applicantName = input.applicantName
    || [input.firstName, input.lastName].filter(Boolean).join(' ').trim()
    || 'Rauf Test';
  await page.getByLabel(/^Müraciət edən şəxsin adı/).fill(applicantName);
  await page.getByLabel(/^Şirkət adı/).fill(input.companyName);
  if (input.tagline) await page.getByLabel(/^Qısa təsvir/).fill(input.tagline);
  if (input.phone) await page.getByLabel(/^Avtosalonun əlaqə nömrəsi/).fill(input.phone);
  if (input.whatsapp) await page.getByLabel(/^WhatsApp nömrəsi/).fill(input.whatsapp);
  // VÖEN and Şəhər were removed from this form entirely (Faza 4 redesign,
  // 2026-09-04) — input.taxId/input.city are accepted for call-site
  // compatibility but intentionally ignored here now.
  if (input.address) {
    await page.getByPlaceholder('Şəhər, küçə, bina…').fill(input.address);
    await page.getByRole('button', { name: 'Əlavə et' }).click();
  }

  if (input.official || input.makes?.length) {
    await page.getByLabel('Rəsmi nümayəndəyəm (Distributor)').click();
    if (input.makes?.length) {
      const makeInput = page.getByRole('combobox').last();
      for (const make of input.makes) {
        await makeInput.fill(make);
        await page.getByRole('button', { name: make, exact: true }).first().click();
      }
    }
  }

  // "Ətraflı məlumat" — collapsed by default; only expand it when the
  // caller actually needs something behind it (hours/about/logo/cover/
  // services), so tests that don't touch those fields don't pay for an
  // extra click+animation.
  if (input.about || input.offersFinancing) {
    await page.getByRole('button', { name: 'Ətraflı məlumat' }).click();
    if (input.about) await page.getByLabel(/^Haqqında/).fill(input.about);
    if (input.offersFinancing) await page.getByLabel('Kreditlə satış').check();
  }

  await page.getByRole('button', { name: 'Müraciəti göndər' }).click();
  // "Müraciət göndərilib" is a <p>, not a heading — see BusinessApplicationView's StatusPanel.
  await expect(page.getByText('Müraciət göndərilib')).toBeVisible({ timeout: 15000 });
}

/** Admin: approves the newest pending business application matching companyName, via the
 * real /business-applications queue UI (search + row action), not a direct API call. */
export async function adminApproveBusinessApplication(adminPage: Page, companyName: string): Promise<void> {
  await adminPage.goto('/business-applications');
  await adminPage.getByPlaceholder(/[Aa]xtar/).fill(companyName);
  const row = adminPage.getByRole('row', { name: new RegExp(companyName) });
  await expect(row).toBeVisible({ timeout: 15000 });
  await row.getByTitle('Təsdiqlə').click();
  await expect(row).toHaveCount(0, { timeout: 15000 });
}

/** Admin: rejects a pending business application with a reason the applicant will see. */
export async function adminRejectBusinessApplication(
  adminPage: Page,
  companyName: string,
  reason: string,
): Promise<void> {
  await adminPage.goto('/business-applications');
  await adminPage.getByPlaceholder(/[Aa]xtar/).fill(companyName);
  const row = adminPage.getByRole('row', { name: new RegExp(companyName) });
  await expect(row).toBeVisible({ timeout: 15000 });
  await row.getByTitle('İmtina').click();
  const dialog = adminPage.getByRole('dialog');
  await dialog.getByLabel('İmtina səbəbi').fill(reason);
  await dialog.getByRole('button', { name: 'İmtina' }).click();
  await expect(row).toHaveCount(0, { timeout: 15000 });
}

export interface OfficialGrant {
  make: string;
  status: string;
  authorizationType: string;
}

/** After approval, the applicant's makes must be ACTIVE OFFICIAL_REPRESENTATIVE grants. */
export async function expectOfficialGrants(
  adminPage: Page,
  dealerId: number,
  makes: string[],
): Promise<void> {
  const res = await adminPage.request.get(`/api/admin/dealers/${dealerId}/brand-authorizations`);
  expect(res.ok(), `brand-authorizations ${res.status()}: ${await res.text()}`).toBeTruthy();
  const grants = (await res.json()) as OfficialGrant[];
  for (const make of makes) {
    const grant = grants.find((g) => g.make === make);
    expect(grant, `missing official grant for ${make}`).toBeTruthy();
    expect(grant?.authorizationType).toBe('OFFICIAL_REPRESENTATIVE');
    expect(grant?.status).toBe('ACTIVE');
  }
}

/**
 * Reloads the applicant page so it re-fetches the approved status (approval happens in a
 * separate admin browser context). Single-stage approval, but not auto-live: it takes the
 * salon to READY, and the owner reviews + explicitly publishes from /dashboard/verification
 * (2026-09-04 product decision — "user özü publish edir"). `_ignored` args are kept for
 * call-site compatibility.
 */
export async function refreshAndSeeApproved(
  page: Page,
  _ctaName?: string,
  _destination?: 'salon' | 'dashboard',
): Promise<void> {
  await expect(async () => {
    const appRes = await page.request.get('/api/dealers/me/business-application');
    expect(appRes.ok(), `business-application ${appRes.status()}: ${await appRes.text()}`).toBeTruthy();
    const app = await appRes.json() as { status?: string };
    expect(app.status, `application status ${app.status}`).toBe('APPROVED');
  }).toPass({ timeout: 20000 });

  const meRes = await page.request.get('/api/auth/me');
  if (!meRes.ok()) {
    throw new Error(`auth/me after approval failed (${meRes.status()}): ${await meRes.text()}`);
  }
  const me = await meRes.json() as {
    userId: number; email: string; firstName: string; lastName: string;
    phone?: string | null; role: string; dealerId?: number | null;
  };
  if (me.role !== 'DEALER') {
    throw new Error(`auth/me after approval still role=${me.role} dealerId=${me.dealerId ?? 'null'}`);
  }
  const refreshRes = await page.request.post('/api/auth/refresh', { headers: await csrfHeaders(page) });
  if (!refreshRes.ok()) {
    throw new Error(`auth/refresh after approval failed (${refreshRes.status()}): ${await refreshRes.text()}`);
  }
  await page.evaluate((user) => {
    window.localStorage.setItem('auth_user', JSON.stringify({
      id: user.userId,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      phone: user.phone ?? null,
      role: user.role,
      dealerId: user.dealerId ?? null,
    }));
  }, me);

  await page.goto('/avtosalonlar/qosul', { waitUntil: 'domcontentloaded' });
  // Approved panel CTA → the salon-profile review screen, not straight to
  // the dashboard — approval only reaches READY, not ACTIVE.
  const cta = page.getByRole('link', { name: 'Profilə keç və yayımla' });
  await expect(cta).toBeVisible({ timeout: 20000 });
  await expect(cta).toHaveAttribute('href', '/dashboard/verification');

  // Click can bounce on a stale BUYER JWT even after /auth/me; the destination is what matters.
  await page.goto('/dashboard/verification', { waitUntil: 'domcontentloaded' });
  await expect(page).toHaveURL(/\/dashboard\/verification/, { timeout: 15000 });
}

export interface SalonProfileInput {
  companyName: string;
  taxId: string;
  description: string;
  logoPath: string;
  coverPaths: string[];
  address: string;
  city: string;
  phone: string;
  whatsapp: string;
  email: string;
}

/** Drives the real /dashboard/verification salon-profile form and submits it for review. */
export async function submitSalonProfile(page: Page, input: SalonProfileInput): Promise<void> {
  await page.goto('/dashboard/verification');
  await expect(page).toHaveURL(/\/dashboard\/verification/, { timeout: 15000 });
  await expect(page.getByLabel(/^Şirkət adı/)).toBeVisible({ timeout: 30000 });

  await page.getByLabel(/^Şirkət adı\*?$/).fill(input.companyName);
  const tagline = page.getByLabel(/^Fəaliyyət sahəsi/);
  if (await tagline.count()) {
    await tagline.fill('Avtomobil satışı');
  }
  // VÖEN was removed from this form (2026-09-04, istifadəçi: "dashboard/
  // verification buradan Şəhər fieldi sil" era) — input.taxId is accepted
  // for call-site compatibility but intentionally ignored here now.

  // Logo/cover, Haqqında and Əlaqə-yerləşmə each live inside their own collapsed
  // accordion section (SalonVerificationView's AccordionSection) — a collapsed
  // section's content isn't mounted, so it must be opened before its fields
  // can be touched.
  await page.getByRole('button', { name: /^Loqo və cover/ }).click();

  // Logo/cover use FileUpload's deferUpload mode here — files are only staged locally now;
  // the actual presign->S3->confirm upload happens on submit (buildPayloadWithFlush's
  // ref.flush() calls), not immediately on selection like the business-application document.
  const fileInputs = page.locator('input[type="file"]');
  await fileInputs.nth(0).setInputFiles(input.logoPath); // logo (variant="avatar", first in DOM)
  await page.waitForTimeout(1500); // local staging only (deferUpload) — no network event to await
  await fileInputs.nth(1).setInputFiles(input.coverPaths); // cover (variant="cover", multiple)
  await page.waitForTimeout(1500);

  await page.getByRole('button', { name: /^Haqqında/ }).click();
  await page.getByLabel(/^Haqqında\*?$/).fill(input.description);

  await page.getByRole('button', { name: /^Əlaqə və yerləşmə/ }).click();
  await page.getByPlaceholder('Şəhər, küçə, bina…').fill(input.address);
  await page.getByRole('button', { name: 'Əlavə et' }).click();
  // City picker was removed from this form the same round as VÖEN —
  // input.city is accepted for call-site compatibility but ignored here.

  await page.getByLabel(/^Mobil nömrə\*?$/).fill(input.phone);
  await page.getByLabel(/^WhatsApp\*?$/).fill(input.whatsapp);
  await page.getByLabel(/^E-poçt\*?$/).fill(input.email);

  await page.getByLabel('Başlanğıc günü').selectOption({ label: 'Bazar ertəsi' });
  await page.getByLabel('Son gün').selectOption({ label: 'Cümə' });
  await page.getByLabel('Açılış vaxtı').selectOption('09:00');
  await page.getByLabel('Bağlanış vaxtı').selectOption('18:00');

  // Submit is where the deferred logo/cover uploads actually fire (flush()) before the
  // salon-profile POST itself — give the whole chain (2 media confirms + submit) real room.
  await page.getByRole('button', { name: 'Təsdiqə göndər' }).click();
  await expect(page.getByText('Admin yoxlaması')).toBeVisible({ timeout: 30000 });
}

/** Admin: approves the pending salon profile review for companyName, via /avtosalonlar. */
export async function adminApproveSalonReview(adminPage: Page, companyName: string): Promise<void> {
  await adminPage.goto('/avtosalonlar');
  await adminPage.getByPlaceholder(/[Aa]xtar/).fill(companyName);
  const row = adminPage.getByRole('row', { name: new RegExp(companyName) });
  await expect(row).toBeVisible({ timeout: 15000 });
  await row.getByTitle('Baxış').click();
  const review = adminPage.getByRole('dialog').first();
  await expect(review).toBeVisible({ timeout: 15000 });
  await review.getByRole('button', { name: /Təsdiqlə|Dəyişikliyi təsdiq et/ }).click();
  await expect(adminPage.getByRole('dialog')).toHaveCount(0, { timeout: 15000 });
}

/** Admin: rejects the pending salon profile (first submit or later edit) with a reason. */
export async function adminRejectSalonReview(
  adminPage: Page,
  companyName: string,
  reason: string,
): Promise<void> {
  await adminPage.goto('/avtosalonlar');
  await adminPage.getByPlaceholder(/[Aa]xtar/).fill(companyName);
  const row = adminPage.getByRole('row', { name: new RegExp(companyName) });
  await expect(row).toBeVisible({ timeout: 15000 });
  await row.getByTitle('Baxış').click();
  const review = adminPage.getByRole('dialog').first();
  await review.getByRole('button', { name: 'İmtina' }).click();
  const rejectDialog = adminPage.getByRole('dialog').filter({ hasText: 'İmtina səbəbi' });
  await rejectDialog.getByLabel('İmtina səbəbi').fill(reason);
  // Cancel and confirm are both labelled "İmtina" in AZ — confirm is the primary last button.
  await rejectDialog.getByRole('button', { name: 'İmtina' }).last().click();
  await expect(adminPage.getByRole('dialog')).toHaveCount(0, { timeout: 15000 });
}

/** Admin: publishes a pending listing so the public chip/card checks can run. */
export async function adminApproveListing(adminPage: Page, listingId: number): Promise<void> {
  const csrfRes = await adminPage.request.get('/api/auth/csrf');
  const { headerName, token } = await csrfRes.json();
  const res = await adminPage.request.patch(`/api/admin/cars/${listingId}/approve`, {
    headers: { [headerName]: token },
  });
  if (res.ok()) return;
  const body = await res.text();
  throw new Error(`approve listing ${listingId} failed (${res.status()}): ${body}`);
}

/** Admin: grants + activates an ORDER_LISTING brand authorization for a make on a dealer.
 * (Sifarişlə is a per-listing choice for any live dealer now; OFFICIAL_REPRESENTATIVE grants
 * are auto-created on approval when the applicant ticks "Rəsmi nümayəndə" — see
 * BusinessApplicationService.approve().) */
export async function adminGrantOrderListing(adminPage: Page, companyName: string, make: string): Promise<void> {
  await adminPage.goto('/avtosalonlar');
  await adminPage.getByPlaceholder(/[Aa]xtar/).fill(companyName);
  const row = adminPage.getByRole('row', { name: new RegExp(companyName) });
  await expect(row).toBeVisible({ timeout: 15000 });
  await row.getByTitle('Marka səlahiyyətləri').click();

  const dialog = adminPage.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Sifarişlə elan', exact: true }).click();
  await dialog.getByLabel('Rəsmi nümayəndəlik markası').fill(make);
  await dialog.getByRole('button', { name: 'Əlavə et' }).click();

  // Precise row-card selector (not hasText+.last() — the deepest div containing `make` text
  // is actually the inner name/badge wrapper, a sibling of the Təsdiqlə button, not an
  // ancestor of it, so that combination silently never matches).
  const authRow = dialog.locator('div.rounded-lg.border', { hasText: make });
  await authRow.getByRole('button', { name: 'Təsdiqlə' }).click();
}

/** Dealer activates the salon (READY -> ACTIVE) on /dashboard/verification. */
export async function activateSalon(page: Page): Promise<void> {
  await page.goto('/dashboard/verification', { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: 'Aktiv et' }).click();
  await expect(page.getByText('Profil aktivdir')).toBeVisible({ timeout: 15000 });
}

/** Submit dealer profile, admin-approve it, then publish (ACTIVE). */
export async function completeAndActivateDealerProfile(
  page: Page,
  adminPage: Page,
  input: SalonProfileInput,
): Promise<void> {
  await submitSalonProfile(page, input);
  await adminApproveSalonReview(adminPage, input.companyName);
  await activateSalon(page);
}

/** Picks the first available option in a cascading spec section, unless it's already
 * auto-selected (single-option cascades sometimes self-fill). Mirrors createListingFlow.ts. */
async function pickFirstOption(page: Page, sectionId: string) {
  const section = page.locator(`#listing-section-${sectionId}`);
  await section.first().waitFor({ state: 'visible', timeout: 15000 });
  const already = section.getByRole('button', { name: 'Seçimi ləğv et' });
  if (await already.count()) return;
  await section.locator('button').first().click();
}

async function maybePickModification(page: Page) {
  const section = page.locator('#listing-section-modification');
  try {
    await section.first().waitFor({ state: 'attached', timeout: 5000 });
  } catch {
    return;
  }
  await pickFirstOption(page, 'modification');
}

/** Real make + model text search (falls back to the first cascade option after that for
 * everything the source data doesn't map cleanly onto our own catalog — year/body/generation/
 * fuel/etc.), real price/mileage/city, the real photo set, and the availableByOrder ("Sifarişlə")
 * toggle when eligible. Ends on the publish confirmation modal. */
export async function createRealListing(page: Page, listing: RealListing, city: string): Promise<void> {
  await page.goto('/dashboard/create');

  await page.getByPlaceholder('Marka axtar...').fill(listing.make);
  await page.getByRole('button', { name: listing.make, exact: true }).click();

  const modelSection = page.locator('#listing-section-model');
  await modelSection.first().waitFor({ state: 'visible', timeout: 15000 });
  const modelOption = modelSection.getByRole('button', { name: listing.model, exact: true });
  if (await modelOption.count()) {
    await modelOption.click();
  } else {
    await pickFirstOption(page, 'model');
  }

  await pickFirstOption(page, 'year');
  await pickFirstOption(page, 'body');
  await pickFirstOption(page, 'generation');
  await pickFirstOption(page, 'fuelType');
  await pickFirstOption(page, 'drivetrain');
  await pickFirstOption(page, 'transmission');
  await maybePickModification(page);
  await pickFirstOption(page, 'color');
  await pickFirstOption(page, 'market');

  const fileInput = page.locator('input[type="file"][accept="image/jpeg,image/png,image/webp"]');
  await fileInput.setInputFiles(listing.photos);
  await expect(page.locator('#listing-section-photos img')).toHaveCount(listing.photos.length, { timeout: 60000 });
  await expect(page.getByText('Yüklənir…')).toHaveCount(0, { timeout: 60000 });

  const numericInputs = page.locator('#listing-section-price input[inputmode="numeric"]');
  await numericInputs.nth(0).fill(String(listing.price));
  await numericInputs.nth(1).fill(String(listing.mileage));

  await page.locator('#listing-section-location').getByRole('button', { name: 'Şəhər seçin' }).click();
  await page.getByRole('button', { name: city, exact: true }).first().click();

  if (listing.availableByOrder) {
    const orderToggle = page.getByLabel('Sifarişlə');
    await expect(orderToggle).toBeVisible({ timeout: 10000 });
    await orderToggle.check();
  }

  await page.getByRole('button', { name: 'Elan yayımla' }).first().click();
  await expect(page.getByRole('heading', { name: 'Elan yaradıldı' })).toBeVisible({ timeout: 20000 });
  await page.getByRole('button', { name: 'Anladım' }).click();
}
