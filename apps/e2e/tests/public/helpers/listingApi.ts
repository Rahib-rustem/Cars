import fs from 'node:fs';
import { expect, type APIRequestContext, type APIResponse } from '@playwright/test';
import { CREATE_LISTING_PHOTOS, uniqueMileage } from './createListingFlow';

/**
 * Listing create over HTTP only, against the real stand — the server-side half of
 * docs/flows/create-listing/CASES.md (LISTING-API-*). The browser cases prove what the form
 * does; these prove what the server enforces whatever a client sends.
 */

/** A fresh CSRF token per mutating call — Spring re-masks it on every /csrf answer (helpers/auth.ts). */
export async function csrf(req: APIRequestContext): Promise<Record<string, string>> {
  const { headerName, token } = await (await req.get('/api/auth/csrf')).json();
  return { [headerName]: token };
}

/** One raw photo through POST /api/media/photos (the web's path since 2026-10-30) — its public URL. */
export async function uploadPhoto(req: APIRequestContext, filePath: string, draftId?: string): Promise<string> {
  const res = await req.post(`/api/media/photos${draftId ? `?draftId=${draftId}` : ''}`, {
    headers: { ...(await csrf(req)), 'Content-Type': 'image/jpeg' },
    data: fs.readFileSync(filePath),
  });
  expect(res.ok(), `photo upload ${res.status()} ${await res.text()}`).toBeTruthy();
  return (await res.json()).publicUrl;
}

/** Fresh uploads of the 3 fixture photos — a photo belongs to one listing only (MEDIA-SEC-004). */
export async function uploadThreePhotos(req: APIRequestContext): Promise<string[]> {
  const urls: string[] = [];
  for (const photo of CREATE_LISTING_PHOTOS) urls.push(await uploadPhoto(req, photo));
  return urls;
}

/** A request the server accepts from a private seller; tests override one field at a time. */
export function listingBody(imageUrls: string[], overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    make: 'Toyota',
    model: 'Camry',
    year: 2018,
    price: 25000,
    priceCurrency: 'AZN',
    mileage: Number(uniqueMileage()),
    mileageUnit: 'km',
    color: 'Ağ',
    fuelType: 'GASOLINE',
    transmission: 'AUTOMATIC',
    condition: 'USED',
    location: 'Bakı',
    contactName: 'Test Satıcı',
    contactPhone: '+994501234567',
    imageUrls,
    ...overrides,
  };
}

export async function postListing(req: APIRequestContext, body: Record<string, unknown>): Promise<APIResponse> {
  return req.post('/api/cars', { headers: await csrf(req), data: body });
}

/** The listing as its owner sees it (real phone, any status). */
export async function ownListing(req: APIRequestContext, id: number): Promise<Record<string, any>> {
  const res = await req.get(`/api/cars/${id}`);
  expect(res.ok(), `GET /api/cars/${id} ${res.status()}`).toBeTruthy();
  return res.json();
}

/** How many listings the signed-in private seller has, any status. */
export async function myListingCount(req: APIRequestContext): Promise<number> {
  const res = await req.get('/api/account/listings?size=1&page=0');
  expect(res.ok(), `GET /api/account/listings ${res.status()}`).toBeTruthy();
  return (await res.json()).totalElements;
}
