import path from 'node:path';
import { test, expect } from '@playwright/test';
import { loginAsAdmin } from './helpers/adminAuth';
import {
  authenticateFreshBuyer,
  localTestPhone,
  submitBusinessApplication,
  adminApproveBusinessApplication,
  refreshAndSeeApproved,
  submitSalonProfile,
  adminApproveSalonReview,
  activateSalon,
} from './helpers/realBusinessFlow';

const PHOTO = path.resolve(__dirname, '../fixtures/car-1-hires.jpg');
const COVER = path.resolve(__dirname, '../fixtures/car-2-hires.jpg');

/**
 * Real local OTP + real forms: official-dealer checkbox, validation, admin
 * approval, salon profile, activate. Uses a 050/051/… 123… number (valid AZ
 * prefix, not a live subscriber) so the OTP response can echo the code.
 */
test.describe('business official flow — real OTP', () => {
  test.setTimeout(8 * 60 * 1000);

  test('invalid phone and wrong OTP stay on login with a product message', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Mobil nömrə').fill('050123');
    await page.getByRole('button', { name: 'Kod al' }).click();
    await expect(page.getByText('Düzgün nömrə daxil edin')).toBeVisible();

    await page.getByLabel('Mobil nömrə').fill('0601234567');
    await page.getByRole('button', { name: 'Kod al' }).click();
    await expect(page.getByText('Düzgün mobil nömrə daxil edin')).toBeVisible();

    await page.getByLabel('Mobil nömrə').fill(localTestPhone());
    const otpSent = page.waitForResponse((r) => r.url().includes('/api/auth/otp/send') && r.ok(), { timeout: 20000 });
    await page.getByRole('button', { name: 'Kod al' }).click();
    await otpSent;
    await expect(page.getByRole('button', { name: 'Təsdiq et' })).toBeVisible({ timeout: 15000 });

    const otpBoxes = page.getByRole('textbox');
    await expect(otpBoxes).toHaveCount(6);
    for (let i = 0; i < 6; i += 1) {
      await otpBoxes.nth(i).fill('0');
    }
    await page.getByRole('button', { name: 'Təsdiq et' }).click();
    await expect(page.getByText('Kod yanlışdır. Yenidən cəhd edin.')).toBeVisible();
    await expect(page).toHaveURL(/login/);
  });

  test('empty submit and official-without-makes stay on the form', async ({ page }) => {
    await authenticateFreshBuyer(page);
    await page.goto('/account/business');
    await expect(page.getByLabel('Şirkət adı')).toBeVisible({ timeout: 30000 });
    await expect(page.getByRole('tab', { name: 'İdxalçı' })).toHaveCount(0);

    await page.getByRole('button', { name: 'Müraciəti göndər' }).click();
    await expect(page.getByText('Bu sahə tələb olunur').first()).toBeVisible();

    await page.getByLabel('Şirkət haqqında').fill('a'.repeat(2000));
    await expect(page.getByLabel('Şirkət haqqında')).toHaveValue('a'.repeat(2000));

    await page.getByLabel('Rəsmi diler kimi müraciət et').click();
    await expect(page.getByText('Rəsmi təmsil etdiyiniz markalar')).toBeVisible();

    await page.getByRole('button', { name: 'Linkdən' }).click();
    await page.getByPlaceholder('https://…').fill('not-a-url');
    await page.getByRole('button', { name: 'Linki əlavə et' }).click();
    await expect(page.getByText('Düzgün şəkil linki daxil edin')).toBeVisible();

    await page.getByLabel('Şirkət adı').fill('Nərgiz Motors MMC');
    await page.getByLabel('VÖEN').fill('1401234561');
    await page.getByLabel('Şirkət haqqında').fill('Bakıda Çin markalarının satışı və servisi.');
    const docUploaded = page.waitForResponse((r) => r.url().includes('/api/media/confirm') && r.ok());
    await page.locator('input[type="file"]').setInputFiles(PHOTO);
    await docUploaded;
    await page.getByLabel(/^Ad\*?$/).fill('Rauf');
    await page.getByLabel(/^Soyad\*?$/).fill('Əliyev');
    await page.getByLabel(/^E-poçt\*?$/).fill('rauf-not-an-email');
    await page.getByRole('button', { name: 'Müraciəti göndər' }).click();
    await expect(page.getByText('Düzgün email daxil edin')).toBeVisible();
    await expect(page.getByText('Müraciət göndərilib')).toHaveCount(0);

    await page.getByLabel(/^E-poçt\*?$/).fill('rauf.aliyev@nargiz-motors.az');
    await page.getByRole('button', { name: 'Müraciəti göndər' }).click();
    await expect(page.getByText('Bu sahə tələb olunur').first()).toBeVisible();
    await expect(page.getByText('Müraciət göndərilib')).toHaveCount(0);
  });

  test('official application -> admin approve -> salon profile -> activate', async ({
    page,
    browser,
  }) => {
    const stamp = Date.now();
    const company = `Nərgiz Motors ${stamp}`;
    const { local: phone } = await authenticateFreshBuyer(page);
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

    const adminContext = await browser.newContext({ baseURL: 'http://localhost:3001' });
    const adminPage = await adminContext.newPage();
    await loginAsAdmin(adminPage);
    await adminApproveBusinessApplication(adminPage, company);

    await refreshAndSeeApproved(page, 'Salon profilinə keç');

    await page.getByRole('button', { name: 'Təsdiqə göndər' }).click();
    await expect(
      page.getByText('Salon loqosunu yükləyin').or(page.getByText('Salon haqqında təsvir yazın')),
    ).toBeVisible();

    await submitSalonProfile(page, {
      companyName: company,
      taxId: '1401234561',
      description:
        'Bakıda Çin markalarının rəsmi satışı və servisi. Stok və sifarişlə avtomobil.',
      logoPath: PHOTO,
      coverPaths: [COVER],
      address: 'Nərimanov r., Fətəli Xan Xoyski 166',
      city: 'Bakı',
      phone,
      whatsapp: phone,
      email: `salon.${stamp}@nargiz-motors.az`,
    });

    await adminApproveSalonReview(adminPage, company);
    await adminContext.close();
    await activateSalon(page);
  });
});
