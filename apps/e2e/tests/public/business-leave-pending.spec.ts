import path from 'node:path';
import { test, expect } from '@playwright/test';
import {
  authenticateFreshBuyer,
  submitBusinessApplication,
} from './helpers/realBusinessFlow';

const PHOTO = path.resolve(__dirname, '../fixtures/car-1-hires.jpg');

/**
 * Submits one official salon application and stops at PENDING so a human can
 * approve it in admin, then complete /dashboard/verification.
 */
test.describe('leave pending official application', () => {
  test.skip(!process.env.LEAVE_PENDING, 'set LEAVE_PENDING=1 to create a pending application for manual admin review');
  test.setTimeout(4 * 60 * 1000);

  test('submit official application and leave it pending', async ({ page }) => {
    const stamp = Date.now();
    const company = `Nərgiz Motors MMC`;
    const { local, e164 } = await authenticateFreshBuyer(page);
    await submitBusinessApplication(page, {
      type: 'SHOWROOM',
      official: true,
      companyName: company,
      taxId: '1401234561',
      notes:
        'Bakıda Çin markalarının rəsmi satışı və servisi ilə məşğuluq. Stok və sifarişlə avtomobil təqdim edirik.',
      makes: ['Changan'],
      documentPath: PHOTO,
      firstName: 'Rauf',
      lastName: 'Əliyev',
      email: `rauf.${stamp}@nargiz-motors.az`,
    });
    await expect(page.getByText('Müraciət göndərilib')).toBeVisible();
    console.log(`PENDING_COMPANY=${company}`);
    console.log(`PENDING_PHONE_LOCAL=${local}`);
    console.log(`PENDING_PHONE_E164=${e164}`);
    console.log(`PENDING_EMAIL=rauf.${stamp}@nargiz-motors.az`);
  });
});
