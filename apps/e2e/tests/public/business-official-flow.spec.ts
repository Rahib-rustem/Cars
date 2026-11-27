import path from 'node:path';
import { test, expect } from '@playwright/test';
import { loginAsAdmin } from './helpers/adminAuth';
import {
  authenticateFreshBuyer,
  localTestPhone,
  submitBusinessApplication,
  adminApproveBusinessApplication,
  adminRejectBusinessApplication,
  expectOfficialGrants,
  refreshAndSeeApproved,
  submitSalonProfile,
  adminApproveSalonReview,
  activateSalon,
  captureBusinessStep,
} from './helpers/realBusinessFlow';

const PHOTO = path.resolve(__dirname, '../fixtures/car-1-hires.jpg');
const COVER = path.resolve(__dirname, '../fixtures/car-2-hires.jpg');

/**
 * Real local OTP + real forms: official-dealer checkbox, validation, admin
 * approval, salon profile, activate. Uses a 050/051/… 123… number (valid AZ
 * prefix, not a live subscriber) so the OTP response can echo the code.
 */
// Temporarily disabled (2026-09-07, istifadəçi: "gələlik testləri söndürək") —
// stale relative to the Faza-4 business-application redesign (separate Ad/Soyad
// fields that no longer exist, a document-upload-via-URL flow that's gone, an old
// "Şirkət haqqında" field name) and not yet updated, same as
// business-lifecycle-deep.spec.ts. Needs the same pass before re-enabling.
test.describe.skip('business official flow — real OTP', () => {
  test.setTimeout(8 * 60 * 1000);

  test('invalid phone and wrong OTP stay on login with a product message', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Mobil nömrə').fill('050123');
    await page.getByRole('button', { name: 'Kod al' }).click();
    await expect(page.getByText('Düzgün nömrə daxil edin')).toBeVisible();

    // 060 (Naxtel) is a real mobile code since 2026-11-27; 011 is not issued at all
    await page.getByLabel('Mobil nömrə').fill('0111234567');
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
    await captureBusinessStep(page, '01-login-wrong-otp');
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
    await captureBusinessStep(page, '02-form-official-without-makes');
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
      firstName: 'Rauf',
      lastName: 'Əliyev',
      email: `rauf.${stamp}@nargiz-motors.az`,
    });

    const pendingApp = await page.request.get('/api/dealers/me/business-application');
    expect(pendingApp.ok()).toBeTruthy();
    const pendingBody = await pendingApp.json() as {
      status?: string;
      officialRequested?: boolean;
      makes?: string[];
      businessType?: string;
    };
    expect(pendingBody.status).toBe('PENDING');
    expect(pendingBody.officialRequested).toBe(true);
    expect(pendingBody.makes).toEqual(['Changan']);
    expect(pendingBody.businessType).toBe('SHOWROOM');
    await captureBusinessStep(page, '03-submitted-pending');

    const adminContext = await browser.newContext({ baseURL: 'http://localhost:3001' });
    const adminPage = await adminContext.newPage();
    await loginAsAdmin(adminPage);
    await adminPage.goto('/business-applications');
    await adminPage.getByPlaceholder(/[Aa]xtar/).fill(company);
    await expect(adminPage.getByRole('row', { name: new RegExp(company) })).toBeVisible({ timeout: 15000 });
    await captureBusinessStep(adminPage, '04-admin-queue-official');
    await adminApproveBusinessApplication(adminPage, company);

    await refreshAndSeeApproved(page, 'Diler profilinə keç');
    const approvedApp = await page.request.get('/api/dealers/me/business-application');
    expect(approvedApp.ok()).toBeTruthy();
    const approvedBody = await approvedApp.json() as {
      status?: string;
      dealerId?: number;
      officialRequested?: boolean;
      makes?: string[];
    };
    expect(approvedBody.status).toBe('APPROVED');
    expect(approvedBody.officialRequested).toBe(true);
    expect(approvedBody.dealerId).toEqual(expect.any(Number));
    await expectOfficialGrants(adminPage, approvedBody.dealerId as number, ['Changan']);
    await captureBusinessStep(page, '05-approved-salon-profile');

    await page.getByLabel(/^Şirkət adı\*?$/).fill('');
    await page.getByRole('button', { name: 'Təsdiqə göndər' }).click();
    await expect(page.getByText('Şirkət adını daxil edin')).toBeVisible();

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

    await captureBusinessStep(page, '06-salon-profile-submitted');
    await adminApproveSalonReview(adminPage, company);
    await adminContext.close();
    await activateSalon(page);
    await captureBusinessStep(page, '07-salon-active');
  });

  test('admin reject shows the reason and leaves the form unlocked', async ({ page, browser }) => {
    const stamp = Date.now();
    const company = `Nərgiz Motors Reject ${stamp}`;
    await authenticateFreshBuyer(page);
    await submitBusinessApplication(page, {
      type: 'SHOWROOM',
      official: true,
      companyName: company,
      taxId: '1401234561',
      notes: 'Bakıda Çin markalarının rəsmi satışı və servisi ilə məşğuluq.',
      makes: ['Changan'],
      firstName: 'Rauf',
      lastName: 'Əliyev',
      email: `rauf.reject.${stamp}@nargiz-motors.az`,
    });

    const adminContext = await browser.newContext({ baseURL: 'http://localhost:3001' });
    const adminPage = await adminContext.newPage();
    await loginAsAdmin(adminPage);
    await adminRejectBusinessApplication(
      adminPage,
      company,
      'Sənədlər natamamdır. VÖEN şəhadətnaməsini yenidən yükləyin.',
    );
    await adminContext.close();

    await page.goto('/account/business');
    await expect(page.getByText('Sənədlər natamamdır. VÖEN şəhadətnaməsini yenidən yükləyin.')).toBeVisible({
      timeout: 20000,
    });
    await expect(page.getByRole('button', { name: 'Müraciəti göndər' })).toBeVisible();
    await expect(page.getByLabel('Şirkət adı')).toBeEnabled();
    await captureBusinessStep(page, '08-rejected-can-reapply');
  });
});
