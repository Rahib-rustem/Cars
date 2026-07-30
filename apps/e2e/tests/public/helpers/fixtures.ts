import fs from 'node:fs';
import path from 'node:path';
import type { Page } from '@playwright/test';

const PHOTOS = [1, 2, 3].map((i) => path.resolve(__dirname, '../../fixtures', `car-${i}-hires.jpg`));

/**
 * Creates a real, immediately-ACTIVE, ownerless listing via the admin API (admin-created
 * listings skip the moderation queue — see CarService#createCarAsAdmin) so tests that need a
 * real public listing (favorites, inquiry) don't depend on the buyer create-listing flow or
 * AI moderation. Bootstraps its own throwaway admin session — safe to call from a public-app
 * test since it only talks to the shared backend, not the admin frontend.
 */
async function csrfHeaders(page: Page): Promise<Record<string, string>> {
  const res = await page.request.get('/api/auth/csrf');
  const { headerName, token } = await res.json();
  return { [headerName]: token };
}

export async function createActiveListing(
  page: Page,
  options: { ownerId?: number } = {},
): Promise<{ id: number; slug: string }> {
  const status = await page.request.get('/api/auth/admin/setup-status');
  const { registrationAllowed } = await status.json();
  if (registrationAllowed) {
    const res = await page.request.post('/api/auth/admin/register', {
      headers: await csrfHeaders(page),
      data: {
        firstName: 'Fixture',
        lastName: 'Admin',
        email: 'e2e-admin@example.com',
        password: 'E2eTestPassword123!',
        phone: `+99450${Math.floor(1000000 + Math.random() * 8999999)}`,
      },
    });
    if (!res.ok()) {
      throw new Error(`Admin bootstrap failed (${res.status()}): ${await res.text()}`);
    }
  } else {
    const res = await page.request.post('/api/auth/login', {
      headers: await csrfHeaders(page),
      data: { email: 'e2e-admin@example.com', password: 'E2eTestPassword123!' },
    });
    if (!res.ok()) {
      throw new Error(`Admin login failed (${res.status()}): ${await res.text()}`);
    }
  }

  // Each mutating call fetches its own fresh CSRF token right before use — Spring Security's
  // BREACH-protection XOR-masks a fresh token representation on every /csrf response, and a
  // token captured earlier and reused a few requests later intermittently fails validation.
  const imageUrls: string[] = [];
  for (const filePath of PHOTOS) {
    const fileName = path.basename(filePath);
    const fileSize = fs.statSync(filePath).size;
    const presignRes = await page.request.post('/api/media/presign', {
      headers: await csrfHeaders(page),
      data: { filename: fileName, contentType: 'image/jpeg', mediaType: 'IMAGE', fileSize },
    });
    if (!presignRes.ok()) {
      throw new Error(`Presign failed (${presignRes.status()}): ${await presignRes.text()}`);
    }
    const { uploadUrl, publicUrl } = await presignRes.json();
    // Same-origin relative path (not the absolute uploadUrl) — keeps this on the origin that
    // issued the CSRF cookie, same as a real browser client always would via the Next rewrite.
    const uploadPath = new URL(uploadUrl).pathname;

    const putRes = await page.request.put(uploadPath, {
      headers: { ...(await csrfHeaders(page)), 'Content-Type': 'image/jpeg' },
      data: fs.readFileSync(filePath),
    });
    if (!putRes.ok()) {
      throw new Error(`Upload PUT failed (${putRes.status()}): ${await putRes.text()}`);
    }

    const confirmRes = await page.request.post('/api/media/confirm', {
      headers: await csrfHeaders(page),
      data: { publicUrl, mediaType: 'IMAGE' },
    });
    if (!confirmRes.ok()) {
      throw new Error(`Confirm failed (${confirmRes.status()}): ${await confirmRes.text()}`);
    }
    imageUrls.push(publicUrl);
  }

  const carRes = await page.request.post('/api/admin/cars', {
    headers: await csrfHeaders(page),
    data: {
      make: 'Toyota',
      model: 'Camry',
      year: 2018,
      price: 25000,
      priceCurrency: 'AZN',
      mileage: 80000,
      mileageUnit: 'km',
      color: 'Ağ',
      fuelType: 'GASOLINE',
      transmission: 'AUTOMATIC',
      condition: 'USED',
      location: 'Bakı',
      contactName: 'Fixture Seller',
      contactPhone: '+994551234567',
      imageUrls,
      ...(options.ownerId ? { userId: options.ownerId } : {}),
    },
  });
  if (!carRes.ok()) {
    throw new Error(`Fixture listing creation failed (${carRes.status()}): ${await carRes.text()}`);
  }
  const car = await carRes.json();
  return { id: car.id, slug: car.slug };
}
