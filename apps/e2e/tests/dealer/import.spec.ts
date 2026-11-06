import { test, expect } from '@playwright/test';
import { NO_SESSION, open, sessionOf } from './session';

// DI-E2E-001 — docs/flows/dealer-import/CASES.md
test.use({ storageState: sessionOf('manager') });

const HEADER = 'marka,model,il,qiymet,valyuta,yurus,yanacaq,suretler_qutusu,reng';
const csv = [
  HEADER,
  'Kia,Sportage,2021,32500,USD,41000,Benzin,Avtomat,Ağ',
  'Toyota,Camry,2020,27900,USD,63000,Benzin,Avtomat,Qara',
  'Hyundai,Sonata,2019,19900,USD,88000,Benzin,Avtomat,Boz',
  'Kiya,Sportage,2021,30000,USD,50000,Benzin,Avtomat,Ağ',
].join('\n');

test('template → 3 good rows + 1 bad → preview names the bad row → 3 drafts that only the salon sees', async ({ page, browser }) => {
  await open(page, '/dashboard/import');
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'CSV şablonu' }).click();
  expect((await download).suggestedFilename()).toMatch(/\.csv$/);

  await page.locator('input[type="file"]').setInputFiles({
    name: 'elanlar.csv', mimeType: 'text/csv', buffer: Buffer.from(csv, 'utf-8'),
  });
  await expect(page.getByTestId('import-summary')).toHaveText('3 elan hazırdır · 1 sətirdə xəta var');
  await expect(page.getByTestId('import-row-5')).toContainText('Kiya');

  await page.getByRole('button', { name: '3 qaralama yarat' }).click();
  await expect(page.getByText('3 qaralama yaradıldı.', { exact: false })).toBeVisible();
  await page.getByRole('link', { name: 'Qaralamalara keç' }).click();

  await expect(page.getByText('Toyota Camry 2020')).toBeVisible();
  await expect(page.getByText('Hyundai Sonata 2019')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Foto əlavə et və yayımla' }).first()).toBeVisible();

  // A draft is not public: the salon reads it, an anonymous visitor gets 404.
  const listings = await (await page.request.get('/api/dashboard/listings?status=DRAFT&size=50')).json();
  const draft = listings.content.find((c: { make: string; model: string; year: number }) =>
    c.make === 'Toyota' && c.model === 'Camry' && c.year === 2020);
  expect(draft).toBeTruthy();
  expect((await page.request.get(`/api/cars/${draft.id}`)).status()).toBe(200);
  const anonymous = await browser.newContext(NO_SESSION);
  expect((await anonymous.request.get(`/api/cars/${draft.id}`)).status()).toBe(404);
  await anonymous.close();
});
