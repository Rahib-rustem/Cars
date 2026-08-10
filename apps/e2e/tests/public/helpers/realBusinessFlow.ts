import fs from 'node:fs';
import { expect, type Page } from '@playwright/test';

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

function manifestPath(): string {
  return process.env.QA_REAL_DATA_MANIFEST
    ?? `${__dirname}/../../../../../scripts/data/qa-real-photos/manifest.json`;
}

/** The manifest is gitignored (real turbo.az data must never reach the repo) and CI never runs
 * prep-qa-real-photos.py, so these tests are only ever runnable locally via `npm run
 * qa:real-business` — call this at the top of a describe block so CI reports "skipped", not a
 * hard failure, for a file that was never meant to run there. */
export function manifestExists(): boolean {
  return fs.existsSync(manifestPath());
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
  const sendRes = await page.request.post('/api/auth/otp/send', {
    headers: await csrfHeaders(page),
    data: { phone },
  });
  if (!sendRes.ok()) throw new Error(`OTP send failed (${sendRes.status()}): ${await sendRes.text()}`);
  const { code } = await sendRes.json();
  if (!code) throw new Error('OTP send did not echo a code — backend needs OTP_EXPOSE_CODE=true.');

  const verifyRes = await page.request.post('/api/auth/otp/verify', {
    headers: await csrfHeaders(page),
    data: { phone, code },
  });
  if (!verifyRes.ok()) throw new Error(`OTP verify failed (${verifyRes.status()}): ${await verifyRes.text()}`);
  const auth = await verifyRes.json();

  await page.addInitScript(
    ({ key, user }) => window.localStorage.setItem(key, JSON.stringify(user)),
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
  await page.goto('/');
}

export interface ApplicationInput {
  type: 'SHOWROOM' | 'IMPORTER';
  companyName: string;
  taxId: string;
  notes: string;
  makes?: string[];
  documentPath: string;
  firstName: string;
  lastName: string;
  email: string;
}

/** Drives the real /account/business form end to end (tabs, all required fields, a real
 * document upload) and submits. Assumes an already-authenticated buyer session. */
export async function submitBusinessApplication(page: Page, input: ApplicationInput): Promise<void> {
  await page.goto('/account/business');
  await expect(page.getByRole('heading', { name: 'Biznes müraciəti' })).toBeVisible();

  if (input.type === 'IMPORTER') {
    // The Tabs component renders real ARIA tab roles, not buttons.
    await page.getByRole('tab', { name: 'İdxalçı', exact: true }).click();
  }

  await page.getByLabel('Şirkət adı').fill(input.companyName);
  await page.getByLabel('VÖEN').fill(input.taxId);
  await page.getByLabel('Şirkət haqqında').fill(input.notes);

  if (input.type === 'IMPORTER' && input.makes?.length) {
    // ChipMultiSelect blanks its placeholder once any chip is selected (selectedOptions.length
    // === 0 ? placeholder : '') — getByPlaceholder only matches the very first make, not
    // subsequent ones. role="combobox" stays stable across selections.
    const makeInput = page.getByRole('combobox');
    for (const make of input.makes) {
      await makeInput.fill(make);
      await page.getByRole('button', { name: make, exact: true }).first().click();
    }
  }

  // Waiting for "Yüklənir…" to disappear is a race — it can pass trivially before the upload
  // even starts (no such element exists yet). Bracket the actual presign->S3->confirm sequence
  // with waitForResponse instead, set up *before* triggering the upload.
  const docUploaded = page.waitForResponse((r) => r.url().includes('/api/media/confirm') && r.ok());
  await page.locator('input[type="file"]').setInputFiles(input.documentPath);
  await docUploaded;

  // Required-field labels render with a trailing "*" (see Input.tsx) — match either way
  // rather than hardcoding it, and exact-anchor so "Ad" doesn't also match "Şirkət adı"/"Soyad".
  await page.getByLabel(/^Ad\*?$/).fill(input.firstName);
  await page.getByLabel(/^Soyad\*?$/).fill(input.lastName);
  await page.getByLabel(/^E-poçt\*?$/).fill(input.email);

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

/** Reloads the buyer/dealer page so it re-fetches application status (approval happened in a
 * separate admin browser context — this page has no live push/poll for that). */
export async function refreshAndSeeApproved(page: Page, ctaName: string): Promise<void> {
  await page.goto('/account/business');
  await expect(page.getByRole('link', { name: ctaName })).toBeVisible({ timeout: 15000 });
  await page.getByRole('link', { name: ctaName }).click();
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
  await expect(page.getByLabel('Salon adı')).toBeVisible({ timeout: 15000 });

  await page.getByLabel(/^Salon adı\*?$/).fill(input.companyName);
  await page.getByLabel(/^VÖEN\*?$/).fill(input.taxId);

  // Logo/cover use FileUpload's deferUpload mode here — files are only staged locally now;
  // the actual presign->S3->confirm upload happens on submit (buildPayloadWithFlush's
  // ref.flush() calls), not immediately on selection like the business-application document.
  const fileInputs = page.locator('input[type="file"]');
  await fileInputs.nth(0).setInputFiles(input.logoPath); // logo (variant="avatar", first in DOM)
  await page.waitForTimeout(1500); // local staging only (deferUpload) — no network event to await
  await fileInputs.nth(1).setInputFiles(input.coverPaths); // cover (variant="cover", multiple)
  await page.waitForTimeout(1500);

  await page.getByLabel(/^Haqqında\*?$/).fill(input.description);

  await page.getByPlaceholder('Şəhər, küçə, bina…').fill(input.address);
  await page.getByRole('button', { name: 'Əlavə et' }).click();

  await page.getByRole('button', { name: 'Şəhər seçin' }).click();
  await page.getByRole('button', { name: input.city, exact: true }).first().click();

  await page.getByLabel(/^Mobil nömrə\*?$/).fill(input.phone);
  await page.getByLabel(/^WhatsApp\*?$/).fill(input.whatsapp);
  await page.getByLabel(/^E-poçt\*?$/).fill(input.email);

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
  await adminPage.getByRole('button', { name: 'Təsdiqlə', exact: true }).click();
  await expect(adminPage.getByRole('dialog')).toHaveCount(0, { timeout: 15000 });
}

/** Admin: grants + activates an ORDER_LISTING brand authorization for a make on a Showroom
 * dealer — the manual step a Salon needs for Sifarişlə eligibility (an Importer gets this
 * auto-granted on approval instead, see ImporterApplicationService.approve()). */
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
  await page.goto('/dashboard/verification');
  await page.getByRole('button', { name: 'Aktiv et' }).click();
  await expect(page.getByText('Təsdiqlənib')).toBeVisible({ timeout: 15000 });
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
