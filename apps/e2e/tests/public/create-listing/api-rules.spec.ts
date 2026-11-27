import { expect, request, test } from '@playwright/test';
import { authenticateBuyer } from '../helpers/auth';
import { CREATE_LISTING_PHOTOS } from '../helpers/createListingFlow';
import {
  csrf,
  listingBody,
  myListingCount,
  ownListing,
  postListing,
  uploadPhoto,
  uploadThreePhotos,
} from '../helpers/listingApi';

/**
 * What POST /api/cars enforces whatever a client sends — LISTING-API-*, LISTING-SEC-*,
 * docs/flows/create-listing/CASES.md. Real stand, real session, real uploads; every case starts
 * with its own fresh private seller, so quotas and the duplicate guard never leak between cases.
 */

const PUBLIC = process.env.E2E_PUBLIC_URL ?? 'http://localhost:3000';

test.describe('POST /api/cars — server rules', () => {
  test.setTimeout(90_000);

  test('LISTING-SEC-001 — anonymous: without CSRF 403, with CSRF 401; nothing is created', async () => {
    const anon = await request.newContext({ baseURL: PUBLIC });
    const noCsrf = await anon.post('/api/cars', { data: listingBody(['/media/files/x.jpg']) });
    expect(noCsrf.status()).toBe(403);
    const withCsrf = await anon.post('/api/cars', { headers: await csrf(anon), data: listingBody(['/media/files/x.jpg']) });
    expect(withCsrf.status()).toBe(401);
    await anon.dispose();
  });

  test('LISTING-API-001 — an empty body names every required field', async ({ page }) => {
    await authenticateBuyer(page);
    const res = await postListing(page.request, {});
    expect(res.status()).toBe(400);
    const body = await res.json();
    expect(body.code).toBe('validation.failed');
    for (const field of ['make', 'model', 'year', 'price', 'mileage', 'color', 'fuelType', 'transmission',
      'condition', 'contactName', 'contactPhone', 'imageUrls']) {
      expect(Object.keys(body.errors), field).toContain(field);
    }
    expect(await myListingCount(page.request)).toBe(0);
  });

  test('LISTING-API-002 — 2 photos and 26 photos are both refused as photos_required', async ({ page }) => {
    await authenticateBuyer(page);
    const one = await uploadPhoto(page.request, CREATE_LISTING_PHOTOS[0]);
    for (const imageUrls of [[one, one], Array.from({ length: 26 }, () => one)]) {
      const res = await postListing(page.request, listingBody(imageUrls));
      expect(res.status(), `${imageUrls.length} photos`).toBe(400);
      expect((await res.json()).errors.imageUrls).toBe('validation.photos_required');
    }
  });

  test('LISTING-API-003 — year, price, mileage, phone and VIN out of range or format', async ({ page }) => {
    await authenticateBuyer(page);
    const photos = ['/media/files/unused.jpg', '/media/files/unused2.jpg', '/media/files/unused3.jpg'];
    const cases: Array<[string, Record<string, unknown>]> = [
      ['year', { year: 1899 }],
      ['year', { year: 2031 }],
      ['price', { price: 0 }],
      ['mileage', { mileage: -1 }],
      ['contactPhone', { contactPhone: '0501234567' }],
      ['contactPhone', { contactPhone: '+99450123456' }],
      // the web upper-cases; the server does not — a lower-case VIN is a client bug, refused
      ['vin', { vin: 'jtdbu4ee9a0123456' }],
      ['vin', { vin: 'JTDBU4EE9A012345O' }],
      ['description', { description: 'a'.repeat(4001) }],
      ['contactName', { contactName: 'x'.repeat(121) }],
    ];
    for (const [field, override] of cases) {
      const res = await postListing(page.request, listingBody(photos, override));
      expect(res.status(), JSON.stringify(override).slice(0, 60)).toBe(400);
      expect(Object.keys((await res.json()).errors ?? {}), JSON.stringify(override).slice(0, 60)).toContain(field);
    }
    expect(await myListingCount(page.request)).toBe(0);
  });

  test('LISTING-API-004 — new (0 km) with a damage flag → listing.new_condition_conflict', async ({ page }) => {
    await authenticateBuyer(page);
    const res = await postListing(page.request, listingBody(await uploadThreePhotos(page.request), {
      condition: 'NEW', mileage: 0, hasHit: true,
    }));
    expect(res.status()).toBe(400);
    expect((await res.json()).code).toBe('listing.new_condition_conflict');
    expect(await myListingCount(page.request)).toBe(0);
  });

  test('LISTING-API-005 — a private seller cannot list by-order → listing.order_not_authorized', async ({ page }) => {
    await authenticateBuyer(page);
    const res = await postListing(page.request, listingBody(await uploadThreePhotos(page.request), {
      availableByOrder: true, customsOrigin: 'OTHER',
    }));
    expect(res.status()).toBe(400);
    expect((await res.json()).code).toBe('listing.order_not_authorized');
  });

  test('LISTING-API-006 — an insulting contact name → validation.name_profane', async ({ page }) => {
    await authenticateBuyer(page);
    const res = await postListing(page.request, listingBody(await uploadThreePhotos(page.request), {
      contactName: 'Axmaq Insan',
    }));
    expect(res.status()).toBe(400);
    expect((await res.json()).code).toBe('validation.name_profane');
  });

  test('LISTING-API-007 — the same car twice (same VIN, or same make/model/year/mileage) → listing.duplicate', async ({ page }) => {
    await authenticateBuyer(page);
    const first = listingBody(await uploadThreePhotos(page.request), { vin: 'JTDBU4EE9A0123456' });
    expect((await postListing(page.request, first)).status()).toBe(200);

    const sameCar = await postListing(page.request, { ...first, imageUrls: await uploadThreePhotos(page.request), vin: undefined });
    expect(sameCar.status()).toBe(409);
    expect((await sameCar.json()).code).toBe('listing.duplicate');

    const sameVin = await postListing(page.request, listingBody(await uploadThreePhotos(page.request), {
      model: 'Corolla', vin: 'JTDBU4EE9A0123456',
    }));
    expect(sameVin.status()).toBe(409);
    expect(await myListingCount(page.request)).toBe(1);
  });

  test('LISTING-API-008 — badges, status and contact are the server\'s: client-sent isOfficial/hasShowroom/vinVerified are ignored', async ({ page }) => {
    await authenticateBuyer(page);
    const res = await postListing(page.request, listingBody(await uploadThreePhotos(page.request), {
      isOfficial: true, hasShowroom: true, vinVerified: true, status: 'ACTIVE',
    }));
    expect(res.status()).toBe(200);
    const stored = await ownListing(page.request, (await res.json()).id);
    expect(stored.isOfficial).toBe(false);
    expect(stored.hasShowroom).toBe(false);
    expect(stored.vinVerified).toBe(false);
    expect(stored.status).toBe('PENDING_REVIEW');
  });

  test('LISTING-SEC-002 — the description is stored without script, handlers or javascript: links', async ({ page }) => {
    await authenticateBuyer(page);
    const res = await postListing(page.request, listingBody(await uploadThreePhotos(page.request), {
      description: '<p>Salam <b>alıcı</b></p><script>alert(1)</script><img src=x onerror="alert(2)"><a href="javascript:alert(3)">x</a>',
    }));
    expect(res.status()).toBe(200);
    const { description } = await ownListing(page.request, (await res.json()).id);
    expect(description).toContain('Salam');
    expect(description).not.toMatch(/<script|onerror|javascript:/i);
  });

  test('LISTING-SEC-003 — another seller\'s confirmed photo cannot be attached; the whole create rolls back', async ({ page, browser }) => {
    const other = await browser.newContext({ baseURL: PUBLIC });
    const otherPage = await other.newPage();
    await authenticateBuyer(otherPage);
    const foreign = await uploadPhoto(otherPage.request, CREATE_LISTING_PHOTOS[0]);
    await other.close();

    await authenticateBuyer(page);
    const own = await uploadThreePhotos(page.request);
    const res = await postListing(page.request, listingBody([own[0], own[1], foreign]));
    expect(res.status()).toBe(403);
    expect((await res.json()).code).toBe('media.not_authorized');
    expect(await myListingCount(page.request)).toBe(0);

    // the own photos were not consumed by the failed create — they still publish
    const retry = await postListing(page.request, listingBody(own));
    expect(retry.status()).toBe(200);
  });

  test('LISTING-SEC-004 — a photo already on one listing cannot be put on a second one', async ({ page }) => {
    await authenticateBuyer(page);
    const photos = await uploadThreePhotos(page.request);
    expect((await postListing(page.request, listingBody(photos))).status()).toBe(200);
    const again = await postListing(page.request, listingBody(photos, { model: 'Corolla' }));
    expect(again.status()).toBe(403);
    expect((await again.json()).code).toBe('media.not_authorized');
  });

  test('LISTING-SEC-005 — a URL that is not one of our uploads is refused', async ({ page }) => {
    await authenticateBuyer(page);
    const own = await uploadThreePhotos(page.request);
    const res = await postListing(page.request, listingBody([own[0], own[1], 'https://example.com/car.jpg']));
    expect(res.status()).toBeGreaterThanOrEqual(400);
    expect(res.status()).toBeLessThan(500);
    expect(String((await res.json()).code)).toMatch(/^media\./);
    expect(await myListingCount(page.request)).toBe(0);
  });

  test('LISTING-API-009 — photo order is kept and the first one is the cover; repeated URLs are stored once', async ({ page }) => {
    await authenticateBuyer(page);
    const [a, b, c] = await uploadThreePhotos(page.request);
    const res = await postListing(page.request, listingBody([c, a, b, a]));
    expect(res.status()).toBe(200);
    const stored = await ownListing(page.request, (await res.json()).id);
    const images = stored.media.filter((m: { mediaType: string }) => m.mediaType === 'IMAGE');
    expect(images.map((m: { url: string }) => m.url.split('/').pop())).toEqual([c, a, b].map((u) => u.split('/').pop()));
    expect(stored.primaryImageUrl.split('/').pop()).toBe(c.split('/').pop());
  });

  test('LISTING-API-010 — without a city the server still accepts (only the web form requires it) — FLOW §9 #11', async ({ page }) => {
    await authenticateBuyer(page);
    const res = await postListing(page.request, listingBody(await uploadThreePhotos(page.request), { location: undefined }));
    expect(res.status()).toBe(200);
    expect((await ownListing(page.request, (await res.json()).id)).location ?? null).toBeNull();
  });

  test('LISTING-API-011 — a successful create counts toward the hourly quota; refused ones do not', async ({ page }) => {
    await authenticateBuyer(page);
    // four refused creates (validation, duplicate-free) must not eat the 5-per-hour budget
    for (let i = 0; i < 4; i += 1) {
      expect((await postListing(page.request, listingBody([], {}))).status()).toBe(400);
    }
    for (let i = 0; i < 5; i += 1) {
      const res = await postListing(page.request, listingBody(await uploadThreePhotos(page.request), { model: `Camry ${i}` }));
      expect(res.status(), `create ${i + 1}`).toBe(200);
    }
    const sixth = await postListing(page.request, listingBody(await uploadThreePhotos(page.request), { model: 'Camry 6' }));
    expect(sixth.status()).toBe(429);
    expect(['listing.create_rate_limit', 'listing.pending_limit']).toContain((await sixth.json()).code);
  });
});
