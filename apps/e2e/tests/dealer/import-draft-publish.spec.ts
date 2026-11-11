import { test, expect } from '@playwright/test';
import { photoInput, VALID_PHOTOS } from '../support/media';
import { open, sessionOf } from './session';

// DI-E2E-002 (DI-DRF-007 in a real browser) — docs/flows/dealer-import/CASES.md
test.use({ storageState: sessionOf('manager') });

const csv = [
  'marka,model,il,qiymet,valyuta,yurus,yanacaq,suretler_qutusu,reng',
  'Kia,Rio,2023,18000,USD,42000,Benzin,Avtomat,Ağ',
].join('\n');

test('an imported draft — no generation, modification or market — is published from the edit page', async ({ page }) => {
  // next dev compiles the import and edit routes on first hit, then 3 uploads go through presign → PUT → confirm.
  test.setTimeout(180_000);
  await open(page, '/dashboard/import');
  await page.locator('input[type="file"]').setInputFiles({
    name: 'rio.csv', mimeType: 'text/csv', buffer: Buffer.from(csv, 'utf-8'),
  });
  await page.getByRole('button', { name: '1 qaralama yarat' }).click();
  await expect(page.getByText('1 qaralama yaradıldı.', { exact: false })).toBeVisible();

  const listings = await (await page.request.get('/api/dashboard/listings?status=DRAFT&size=50')).json();
  const draft = listings.content
    .filter((c: { make: string; model: string; year: number }) => c.make === 'Kia' && c.model === 'Rio' && c.year === 2023)
    .sort((a: { id: number }, b: { id: number }) => b.id - a.id)[0];
  expect(draft).toBeTruthy();
  // What the import stores: none of the answers the create form's vehicle step would demand.
  const stored = await (await page.request.get(`/api/cars/${draft.id}`)).json();
  expect(stored.marketId ?? null).toBeNull();
  expect(stored.modificationId ?? null).toBeNull();

  await open(page, `/dashboard/listings/${draft.id}/edit`);
  // The edit page's media card has no #listing-section-photos anchor (uploadPhotos waits on it) — count the tiles.
  await photoInput(page).setInputFiles(VALID_PHOTOS.map((f) => f.path));
  await expect(page.getByRole('button', { name: /Sıranı dəyişmək/ })).toHaveCount(3, { timeout: 60_000 });
  await expect(page.getByText('Yüklənir…')).toHaveCount(0, { timeout: 60_000 });
  await page.getByRole('button', { name: 'Yayımla' }).click();

  await expect(page.getByRole('heading', { name: /Elan (yeniləndi|yaradıldı)/ })).toBeVisible({ timeout: 20_000 });
  const after = await (await page.request.get(`/api/cars/${draft.id}`)).json();
  expect(after.status).toBe('PENDING_REVIEW');
  expect(after.media.length).toBe(3);
});
