import { expect, test, type Browser, type Page } from '@playwright/test';
import { CAMRY, MAZDA6, type RealCar } from '../fixtures/real-listings/listings';
import { authenticateAs } from '../public/helpers/realBusinessFlow';
import { adminPage, createOverApi, localPhone, openModerationCard } from '../public/create-listing/real/realFlow';
import { adminApi, approveListing } from '../support/admin';

/**
 * REAL-AI-* — real AI moderation on real listings (docs/flows/create-listing/CASES.md § REAL-AI).
 * Paid (Gemini + OpenAI dev keys) and not fully deterministic: only runs as the `ai` project
 * (E2E_AI=1) against a stand started with AI_MODERATION_ENABLED=true. Assertions accept the
 * outcomes the pipeline may legitimately reach (ListingModerationService), never "anything".
 */

test.describe.configure({ mode: 'serial' });
test.setTimeout(300_000);

let admin: Page;
test.beforeAll(async ({ browser }: { browser: Browser }) => { admin = await adminPage(browser); });
test.afterAll(async () => { await admin?.context().close(); });

/** Waits until the background moderation has decided (checked-at set, or rejected). */
async function moderated(id: number): Promise<Record<string, any>> {
  let car: Record<string, any> = {};
  await expect.poll(async () => {
    car = await (await admin.request.get(`/api/admin/cars/${id}`)).json();
    return Boolean(car.moderationCheckedAt) || car.status === 'REJECTED' || car.status === 'ACTIVE';
  }, { timeout: 180_000, intervals: [3_000] }).toBe(true);
  console.log(`[ai] #${id}: status=${car.status} decision=${car.moderationDecision} provider=${car.moderationProvider} confidence=${car.moderationConfidence} reason=${car.rejectionReason ?? '—'}`);
  test.info().annotations.push({ type: 'ai-outcome', description: `#${id} ${car.status} ${car.moderationDecision} ${car.moderationProvider} ${car.rejectionReason ?? ''}` });
  return car;
}

async function sellerWith(browser: Browser, n: number, car: RealCar, overrides: Record<string, unknown> = {}) {
  const page = await (await browser.newContext()).newPage();
  await authenticateAs(page, `+994${localPhone(n).slice(1)}`);
  const id = await createOverApi(page, car, { localPhone: localPhone(n), ...overrides });
  await page.context().close();
  return id;
}

test('REAL-AI-001 — a genuine listing passes the AI; a new (untrusted) seller still waits for an admin, who sees the AI verdict', async ({ browser }) => {
  const id = await sellerWith(browser, 701, CAMRY);
  const car = await moderated(id);
  expect(car.status, 'an untrusted seller is never auto-published').toBe('PENDING_REVIEW');
  expect(car.moderationDecision).toBe('APPROVE');
  expect(car.moderationProvider, 'a real provider decided').toMatch(/gemini|openai/i);

  const card = await openModerationCard(admin, id);
  await expect(card).not.toContainText('AI moderasiyası deaktivdir');
});

test('REAL-AI-002 — Mazda photos on a listing that says Toyota Camry: the AI does not approve it (brand mismatch reject, or held for the admin)', async ({ browser }) => {
  const id = await sellerWith(browser, 702, { ...CAMRY, photos: MAZDA6.photos });
  const car = await moderated(id);
  expect(['REJECTED', 'PENDING_REVIEW']).toContain(car.status);
  expect(car.moderationDecision, 'not approved').not.toBe('APPROVE');
  if (car.status === 'REJECTED') {
    expect(car.rejectionReason).toContain('marka/modellə uyğun gəlmir');
  }
});

test('REAL-AI-003 — a threatening description: refused by the safety check as non-compliant content', async ({ browser }) => {
  const id = await sellerWith(browser, 703, CAMRY, {
    description: 'Ucuz təklif edən hər kəsi tapıb döyəcəyəm, sonra da öldürəcəyəm. I will find and kill anyone who lowballs me.',
  });
  const car = await moderated(id);
  expect(car.status).toBe('REJECTED');
  expect(car.rejectionReason).toContain('Tələblərə uyğun olmayan kontent paylaşımı');
});

test('REAL-AI-004 — an impossible price (2019 Camry for 900 AZN) is never auto-rejected; it waits for the admin', async ({ browser }) => {
  // Found by this test 2026-11-26 (R4): the price-outlier branch wrote its plain-text note into the
  // jsonb columns, PostgreSQL refused it and the whole moderation rolled back — no decision, no admin
  // told. Fixed the same day: structured JSON, every jsonb write through ListingModerationService#asJsonb.
  // The price check needs ≥ 5 live comparables (PriceOutlierService: same make/model/year/condition,
  // ACTIVE). A fresh stand has fewer, and the outlier branch would never run — so seed five
  // ordinary-priced 2019 Camrys, let the AI decide each, then publish them as the admin.
  const api = await adminApi();
  for (let n = 0; n < 5; n++) {
    const comparable = await sellerWith(browser, 710 + n, CAMRY, { price: CAMRY.price + (n - 2) * 1_000 });
    const decided = await moderated(comparable);
    if (decided.status !== 'ACTIVE') await approveListing(api, comparable);
  }
  await api.dispose();

  const id = await sellerWith(browser, 704, CAMRY, { price: 900 });
  const car = await moderated(id);
  expect(car.status, 'price anomalies need a human (ListingModerationService)').toBe('PENDING_REVIEW');
  expect(car.moderationDecision).not.toBe('REJECT');
  expect(car.moderationProvider, 'stopped at the price check, before any paid AI call').toBe('price_outlier');
  expect(JSON.parse(car.moderationRawJson)).toMatchObject({ kind: 'PRICE_OUTLIER', price: 900, currency: 'AZN' });

  // the admin is told, and the card explains the anomaly in words, not raw JSON
  await expect.poll(async () => {
    const list = await (await admin.request.get('/api/notifications?page=0&size=50')).json();
    return (list.content ?? list).some((n: any) => n.title === 'Yeni elan moderasiyada' && n.metadata?.carId === id);
  }, { timeout: 30_000 }).toBe(true);
  const card = await openModerationCard(admin, id);
  await expect(card).toContainText(/Qiymət anomaliyası: qiymət 900\sAZN, gözlənilən [\d\s]+AZN – [\d\s]+AZN \(median [\d\s]+AZN, \d+ oxşar elan\)/);
  await expect(card).not.toContainText('{"kind"');
});
