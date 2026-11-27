import { expect, request, test, type APIRequestContext } from '@playwright/test';
import { authenticateBuyer } from '../helpers/auth';
import { CREATE_LISTING_PHOTOS } from '../helpers/createListingFlow';
import { csrf, listingBody, ownListing, postListing, uploadPhoto, uploadThreePhotos } from '../helpers/listingApi';
import { adminApi, approveListing, rejectListing } from '../../support/admin';

/**
 * Admin side of listing creation, over HTTP — LISTING-ADM-*, docs/flows/create-listing/CASES.md.
 * Owner rule (2026-11-25): an admin creates a listing exactly as a user does; the server half of
 * that rule is that POST /api/admin/cars enforces the same validators and media ownership as
 * POST /api/cars. Admin-only: assign to a dealer/user, published at once (no moderation).
 * Also the end of every user's create journey: the admin approves or rejects it.
 */

const PUBLIC = process.env.E2E_PUBLIC_URL ?? 'http://localhost:3000';

async function adminCreate(admin: APIRequestContext, body: Record<string, unknown>) {
  return admin.post('/api/admin/cars', { headers: await csrf(admin), data: body });
}

async function anonymousGet(path: string) {
  const anon = await request.newContext({ baseURL: PUBLIC });
  const res = await anon.get(path);
  const status = res.status();
  await anon.dispose();
  return status;
}

test.describe('admin creates a listing — server rules', () => {
  test.setTimeout(120_000);
  let admin: APIRequestContext;
  test.beforeAll(async () => { admin = await adminApi(); });
  test.afterAll(async () => { await admin.dispose(); });

  test('LISTING-ADM-003 — a valid admin listing is published at once and is public', async () => {
    const res = await adminCreate(admin, listingBody(await uploadThreePhotos(admin)));
    expect(res.status(), await res.text()).toBe(201);
    const created = await res.json();
    expect(created.status).toBe('ACTIVE');
    expect(await anonymousGet(`/api/cars/${created.id}`)).toBe(200);
  });

  test('LISTING-ADM-002 — a body without contact name/phone is refused, exactly like a user\'s', async () => {
    // Until 2026-11-27 the panel's own CarFormModal sent exactly this body and every save answered
    // 400 (FLOW §9 #13). The shared form always sends both (REAL-CRT-004 proves it in the browser);
    // the server rule stays: no contact, no listing — for an admin too.
    const { contactName: _n, contactPhone: _p, ...noContact } = listingBody(await uploadThreePhotos(admin));
    const res = await adminCreate(admin, noContact);
    expect(res.status(), await res.text()).toBe(400);
    expect(Object.keys((await res.json()).errors)).toEqual(expect.arrayContaining(['contactName', 'contactPhone']));
  });

  test('LISTING-ADM-004 — the same validators as a user: photos, new + damage, insulting name, phone format', async () => {
    const one = await uploadPhoto(admin, CREATE_LISTING_PHOTOS[0]);
    const twoPhotos = await adminCreate(admin, listingBody([one, one]));
    expect(twoPhotos.status()).toBe(400);
    expect((await twoPhotos.json()).errors.imageUrls).toBe('validation.photos_required');

    const badPhone = await adminCreate(admin, listingBody([one, one, one], { contactPhone: '0501234567' }));
    expect(badPhone.status()).toBe(400);
    expect(Object.keys((await badPhone.json()).errors)).toContain('contactPhone');

    const photos = await uploadThreePhotos(admin);
    const newDamaged = await adminCreate(admin, listingBody(photos, { condition: 'NEW', mileage: 0, hasHit: true }));
    expect(newDamaged.status()).toBe(400);
    expect((await newDamaged.json()).code).toBe('listing.new_condition_conflict');

    const profane = await adminCreate(admin, listingBody(photos, { contactName: 'Axmaq Insan' }));
    expect(profane.status()).toBe(400);
    expect((await profane.json()).code).toBe('validation.name_profane');
  });

  test('LISTING-ADM-005 — assigned to a user: the listing is that user\'s, and may use that user\'s own uploads', async ({ browser }) => {
    const seller = await browser.newContext({ baseURL: PUBLIC });
    const sellerPage = await seller.newPage();
    const { userId } = await authenticateBuyer(sellerPage);
    const sellersPhotos = await uploadThreePhotos(sellerPage.request);

    const res = await adminCreate(admin, listingBody(sellersPhotos, { userId }));
    expect(res.status(), await res.text()).toBe(201);
    const { id } = await res.json();

    const mine = await (await sellerPage.request.get('/api/account/listings?size=5&page=0')).json();
    expect(mine.content.map((c: { id: number }) => c.id)).toContain(id);
    await seller.close();
  });

  test('LISTING-ADM-006 — an admin cannot attach a user\'s upload to a listing that is not that user\'s', async ({ browser }) => {
    const seller = await browser.newContext({ baseURL: PUBLIC });
    const sellerPage = await seller.newPage();
    await authenticateBuyer(sellerPage);
    const sellersPhoto = await uploadPhoto(sellerPage.request, CREATE_LISTING_PHOTOS[0]);
    await seller.close();

    const own = await uploadThreePhotos(admin);
    const res = await adminCreate(admin, listingBody([own[0], own[1], sellersPhoto]));
    expect(res.status()).toBe(403);
    expect((await res.json()).code).toBe('media.not_authorized');
  });

  test('LISTING-ADM-007 — a non-admin is refused at /api/admin/cars', async ({ page }) => {
    await authenticateBuyer(page);
    const res = await page.request.post('/api/admin/cars', {
      headers: await csrf(page.request), data: listingBody(await uploadThreePhotos(page.request)),
    });
    expect(res.status()).toBe(403);
  });
});

test.describe('the end of a user\'s create journey — admin moderation', () => {
  test.setTimeout(120_000);
  let admin: APIRequestContext;
  test.beforeAll(async () => { admin = await adminApi(); });
  test.afterAll(async () => { await admin.dispose(); });

  test('LISTING-ADM-010 — a new user listing waits in the admin queue and is not public', async ({ page }) => {
    await authenticateBuyer(page);
    const res = await postListing(page.request, listingBody(await uploadThreePhotos(page.request)));
    const { id } = await res.json();
    const queue = await (await admin.get('/api/admin/cars?status=PENDING_REVIEW&size=50&sort=createdAt,desc')).json();
    expect(queue.content.map((c: { id: number }) => c.id)).toContain(id);
    expect(await anonymousGet(`/api/cars/${id}`)).toBe(404);
  });

  test('LISTING-ADM-011 — approved: active, public, the seller sees it live', async ({ page }) => {
    await authenticateBuyer(page);
    const { id } = await (await postListing(page.request, listingBody(await uploadThreePhotos(page.request)))).json();
    await approveListing(admin, id);
    expect((await ownListing(page.request, id)).status).toBe('ACTIVE');
    expect(await anonymousGet(`/api/cars/${id}`)).toBe(200);
  });

  test('LISTING-ADM-012 — rejected with a reason: not public, the seller sees the reason', async ({ page }) => {
    await authenticateBuyer(page);
    const { id } = await (await postListing(page.request, listingBody(await uploadThreePhotos(page.request)))).json();
    await rejectListing(admin, id, 'Şəkillər avtomobilə aid deyil');
    const stored = await ownListing(page.request, id);
    expect(stored.status).toBe('REJECTED');
    expect(stored.rejectionReason).toContain('Şəkillər avtomobilə aid deyil');
    expect(await anonymousGet(`/api/cars/${id}`)).toBe(404);
  });
});
