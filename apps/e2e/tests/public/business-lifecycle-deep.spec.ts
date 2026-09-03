import path from 'node:path';
import { test, expect, type Browser, type Page } from '@playwright/test';
import { authenticateBuyer } from './helpers/auth';
import { loginAsAdmin } from './helpers/adminAuth';
import {
  fillAndPublishDealerListing,
  fillAndPublishListing,
  getMyLatestListing,
} from './helpers/createListingFlow';
import {
  activateSalon,
  adminApproveBusinessApplication,
  adminApproveListing,
  adminApproveSalonReview,
  adminRejectBusinessApplication,
  adminRejectSalonReview,
  authenticateFreshBuyer,
  completeAndActivateDealerProfile,
  expectOfficialGrants,
  refreshAndSeeApproved,
  submitBusinessApplication,
  submitSalonProfile,
  type ApplicationInput,
} from './helpers/realBusinessFlow';

const PHOTO = path.resolve(__dirname, '../fixtures/car-1-hires.jpg');
const COVER = path.resolve(__dirname, '../fixtures/car-2-hires.jpg');

test.describe('business lifecycle — every activity, listing, chat, sold', () => {
  test.setTimeout(20 * 60 * 1000);

  test('business form surfaces every required-field message', async ({ page }) => {
    await authenticateFreshBuyer(page);
    await page.goto('/account/business');
    await expect(page.getByLabel('Şirkət adı')).toBeVisible({ timeout: 30000 });

    await page.getByRole('button', { name: 'Müraciəti göndər' }).click();
    await expect(page.getByText('Bu sahə tələb olunur').first()).toBeVisible();

    await page.getByLabel('Fiziki salonum var').click();
    await page.getByLabel('Rəsmi diler kimi müraciət et').click();
    await expect(page.getByText('Rəsmi təmsil etdiyiniz markalar')).toBeVisible();
    await page.getByRole('button', { name: 'Müraciəti göndər' }).click();
    await expect(page.getByText('Bu sahə tələb olunur').first()).toBeVisible();
    await expect(page.getByRole('button', { name: 'Müraciəti göndər' })).toBeVisible();
  });

  test('salon: reject+reason, reapply, approve, profile validations, reject, edit, activate, listing, chat, sold', async ({ page, browser }) => {
    const stamp = Date.now();
    const company = `Nərgiz Salon Deep ${stamp}`;
    const rejectAppReason = 'Sənədlər natamamdır. VÖEN şəhadətnaməsini yenidən yükləyin.';
    const rejectProfileReason = 'Loqo oxunmur. Daha aydın loqo yükləyin.';

    await authenticateFreshBuyer(page);
    await submitApplication(page, {
      company,
      stamp,
      official: false,
      operatesSalon: true,
    });

    const admin = await openAdmin(browser);
    await adminRejectBusinessApplication(admin.page, company, rejectAppReason);

    await page.goto('/account/business');
    await expect(page.getByText(rejectAppReason)).toBeVisible({ timeout: 20000 });
    await expect(page.getByText('Müraciət imtina edildi')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Müraciəti göndər' })).toBeVisible();
    await expect(page.getByLabel('Şirkət adı')).toBeEnabled();

    await submitApplication(page, {
      company,
      stamp,
      official: false,
      operatesSalon: true,
      email: `salon.deep.retry.${stamp}@nargiz-motors.az`,
    });
    await adminApproveBusinessApplication(admin.page, company);
    await refreshAndSeeApproved(page, 'Diler profilinə keç');

    // Approval copies company name onto the dealer row. Clear it so the required
    // message fires. Logo and cover are required; address/hours stay optional.
    await page.getByLabel(/^Şirkət adı\*?$/).fill('');
    await page.getByRole('button', { name: 'Təsdiqə göndər' }).click();
    await expect(page.getByText('Şirkət adını daxil edin')).toBeVisible();
    await expect(page.getByText('Loqonu yükləyin')).toBeVisible();
    await expect(page.getByText('Cover şəkil yükləyin')).toBeVisible();

    await page.getByLabel(/^Şirkət adı\*?$/).fill(company);
    await page.getByLabel(/^E-poçt/).fill('not-an-email');
    await page.getByRole('button', { name: 'Təsdiqə göndər' }).click();
    await expect(page.getByText('Düzgün e-poçt ünvanı daxil edin')).toBeVisible();
    await expect(page.getByText('Loqonu yükləyin')).toBeVisible();

    await submitSalonProfile(page, {
      companyName: company,
      taxId: '1401234561',
      description: 'Bakıda stok və sifarişlə avtomobil satışı.',
      logoPath: PHOTO,
      coverPaths: [COVER],
      address: 'Nərimanov r., Fətəli Xan Xoyski 166',
      city: 'Bakı',
      phone: '+994501234567',
      whatsapp: '+994501234567',
      email: `salon.deep.${stamp}@nargiz-motors.az`,
    });

    await adminRejectSalonReview(admin.page, company, rejectProfileReason);
    await page.goto('/dashboard/verification');
    await expect(page.getByText('İmtina edilib')).toBeVisible({ timeout: 20000 });
    await expect(page.getByText(rejectProfileReason)).toBeVisible();
    await expect(page.getByText('Düzəliş edib yenidən təsdiqə göndərin.')).toBeVisible();

    await page.getByLabel(/^Haqqında\*?$/).fill('Bakıda stok və sifarişlə avtomobil satışı. Servis də var.');
    await page.getByRole('button', { name: 'Təsdiqə göndər' }).click();
    await expect(page.getByText('Admin yoxlaması')).toBeVisible({ timeout: 30000 });

    await adminApproveSalonReview(admin.page, company);
    await activateSalon(page);

    await page.getByLabel(/^Haqqında\*?$/).fill('Yenilənmiş təsvir — əlavə edit təsdiqə gedir.');
    await page.getByRole('button', { name: 'Təsdiqə göndər' }).click();
    await expect(page.getByText('Admin yoxlaması')).toBeVisible({ timeout: 30000 });
    await adminApproveSalonReview(admin.page, company);
    await page.goto('/dashboard/verification');
    await expect(page.getByText('Profil aktivdir')).toBeVisible({ timeout: 20000 });

    await fillAndPublishDealerListing(page, { price: '48111', mileage: '41200' });
    const stock = await getMyLatestListing(page, 'dashboard');
    await adminApproveListing(admin.page, stock.id);
    await expectPublicIdentity(page, stock.slug, {
      chip: 'Salon',
      dealerName: company,
      officialCard: false,
    });

    await fillAndPublishDealerListing(page, { availableByOrder: true, price: '48222', mileage: '88400' });
    const byOrder = await getMyLatestListing(page, 'dashboard');
    await adminApproveListing(admin.page, byOrder.id);
    await expectPublicIdentity(page, byOrder.slug, {
      chip: 'Sifarişlə',
      dealerName: company,
      officialCard: false,
    });

    await runInquiryReplyManyMessagesAndSold(page, browser, admin.page, stock);
    await admin.context.close();
  });

  test('no-salon dealer: in-stock is Salon, optional Sifarişlə, dealer card still shows', async ({ page, browser }) => {
    const stamp = Date.now();
    const company = `Caspian Trade Deep ${stamp}`;
    await authenticateFreshBuyer(page);
    await submitApplication(page, { company, stamp, official: false, operatesSalon: false });

    const admin = await openAdmin(browser);
    await adminApproveBusinessApplication(admin.page, company);
    await refreshAndSeeApproved(page, 'Diler profilinə keç');
    await completeAndActivateDealerProfile(page, admin.page, {
      companyName: company,
      taxId: '1401234561',
      description: 'Stok və sifarişlə avtomobil satışı.',
      logoPath: PHOTO,
      coverPaths: [COVER],
      address: 'Nərimanov r., Fətəli Xan Xoyski 166',
      city: 'Bakı',
      phone: '+994501234567',
      whatsapp: '+994501234567',
      email: `nosalon.deep.${stamp}@nargiz-motors.az`,
    });

    await fillAndPublishDealerListing(page, { price: '48333', mileage: '42300' });
    const stock = await getMyLatestListing(page, 'dashboard');
    await adminApproveListing(admin.page, stock.id);
    await expectPublicIdentity(page, stock.slug, {
      chip: 'Salon',
      dealerName: company,
      officialCard: false,
    });

    await fillAndPublishDealerListing(page, { availableByOrder: true, price: '48444', mileage: '89600' });
    const byOrder = await getMyLatestListing(page, 'dashboard');
    await adminApproveListing(admin.page, byOrder.id);
    await expectPublicIdentity(page, byOrder.slug, {
      chip: 'Sifarişlə',
      dealerName: company,
      officialCard: false,
    });
    await runInquiryReplyManyMessagesAndSold(page, browser, admin.page, stock);
    await admin.context.close();
  });

  test('official salon: stock is Rəsmi, by-order is Sifarişlə, card is Rəsmi nümayəndə', async ({ page, browser }) => {
    const stamp = Date.now();
    const company = `Rəsmi Salon Deep ${stamp}`;
    await authenticateFreshBuyer(page);
    await submitApplication(page, {
      company,
      stamp,
      official: true,
      operatesSalon: true,
      makes: ['Toyota'],
    });

    const admin = await openAdmin(browser);
    await adminApproveBusinessApplication(admin.page, company);
    const approved = await page.request.get('/api/dealers/me/business-application');
    const body = await approved.json() as { dealerId?: number };
    await expectOfficialGrants(admin.page, body.dealerId as number, ['Toyota']);

    await refreshAndSeeApproved(page, 'Diler profilinə keç');
    await submitSalonProfile(page, {
      companyName: company,
      taxId: '1401234561',
      description: 'Toyota rəsmi satışı.',
      logoPath: PHOTO,
      coverPaths: [COVER],
      address: 'Nərimanov r., Fətəli Xan Xoyski 166',
      city: 'Bakı',
      phone: '+994501234567',
      whatsapp: '+994501234567',
      email: `official.salon.${stamp}@nargiz-motors.az`,
    });
    await adminApproveSalonReview(admin.page, company);
    await activateSalon(page);

    await fillAndPublishDealerListing(page, { price: '48555', mileage: '43400' });
    const stock = await getMyLatestListing(page, 'dashboard');
    await adminApproveListing(admin.page, stock.id);
    await expectPublicIdentity(page, stock.slug, {
      chip: 'Rəsmi',
      dealerName: company,
      officialCard: true,
    });

    await fillAndPublishDealerListing(page, { availableByOrder: true, price: '48666', mileage: '90700' });
    const byOrder = await getMyLatestListing(page, 'dashboard');
    await adminApproveListing(admin.page, byOrder.id);
    await expectPublicIdentity(page, byOrder.slug, {
      chip: 'Sifarişlə',
      dealerName: company,
      officialCard: true,
    });
    await runInquiryReplyManyMessagesAndSold(page, browser, admin.page, stock);
    await admin.context.close();
  });

  test('official without salon: stock is Rəsmi, dealer card still official', async ({ page, browser }) => {
    const stamp = Date.now();
    const company = `Rəsmi Trade Deep ${stamp}`;
    await authenticateFreshBuyer(page);
    await submitApplication(page, {
      company,
      stamp,
      official: true,
      operatesSalon: false,
      makes: ['Toyota'],
    });

    const admin = await openAdmin(browser);
    await adminApproveBusinessApplication(admin.page, company);
    await refreshAndSeeApproved(page, 'Diler profilinə keç');
    await completeAndActivateDealerProfile(page, admin.page, {
      companyName: company,
      taxId: '1401234561',
      description: 'Toyota rəsmi satışı, fiziki salon yoxdur.',
      logoPath: PHOTO,
      coverPaths: [COVER],
      address: 'Nərimanov r., Fətəli Xan Xoyski 166',
      city: 'Bakı',
      phone: '+994501234567',
      whatsapp: '+994501234567',
      email: `official.trade.${stamp}@nargiz-motors.az`,
    });

    await fillAndPublishDealerListing(page, { price: '48777', mileage: '44500' });
    const stock = await getMyLatestListing(page, 'dashboard');
    await adminApproveListing(admin.page, stock.id);
    await expectPublicIdentity(page, stock.slug, {
      chip: 'Rəsmi',
      dealerName: company,
      officialCard: true,
    });
    await runInquiryReplyManyMessagesAndSold(page, browser, admin.page, stock);
    await admin.context.close();
  });

  test('az/en/ru publish the same required and badge messages', async ({ page, browser }) => {
    await authenticateFreshBuyer(page);

    const locales = [
      {
        code: 'az',
        submit: 'Müraciəti göndər',
        required: 'Bu sahə tələb olunur',
        official: 'Rəsmi diler kimi müraciət et',
        makes: 'Rəsmi təmsil etdiyiniz markalar',
        company: 'Şirkət adı',
      },
      {
        code: 'en',
        submit: 'Submit application',
        required: 'This field is required',
        official: 'Apply as an official dealer',
        makes: 'Makes you officially represent',
        company: 'Company name',
      },
      {
        code: 'ru',
        submit: 'Отправить заявку',
        required: 'Это поле обязательно',
        official: 'Подать заявку как официальный дилер',
        makes: 'Марки, которые вы официально представляете',
        company: 'Название компании',
      },
    ] as const;

    for (const locale of locales) {
      await page.context().addCookies([{ name: 'locale', value: locale.code, url: 'http://localhost:3000' }]);
      await page.goto('/account/business');
      await expect(page.getByLabel(locale.company)).toBeVisible({ timeout: 30000 });
      await page.getByRole('button', { name: locale.submit }).click();
      await expect(page.getByText(locale.required).first()).toBeVisible();
      await page.getByLabel(locale.official).click();
      await expect(page.getByText(locale.makes, { exact: true })).toBeVisible();
      await page.getByRole('button', { name: locale.submit }).click();
      await expect(page.getByText(locale.required).first()).toBeVisible();
    }

    const stamp = Date.now();
    const company = `Locale Publish Deep ${stamp}`;
    await page.context().addCookies([{ name: 'locale', value: 'az', url: 'http://localhost:3000' }]);
    await submitApplication(page, { company, stamp, official: true, operatesSalon: true, makes: ['Toyota'] });
    const admin = await openAdmin(browser);
    await adminApproveBusinessApplication(admin.page, company);
    await refreshAndSeeApproved(page, 'Diler profilinə keç');
    await completeAndActivateDealerProfile(page, admin.page, {
      companyName: company,
      taxId: '1401234561',
      description: 'Toyota rəsmi satışı — dil yoxlaması.',
      logoPath: PHOTO,
      coverPaths: [COVER],
      address: 'Nərimanov r., Fətəli Xan Xoyski 166',
      city: 'Bakı',
      phone: '+994501234567',
      whatsapp: '+994501234567',
      email: `locale.deep.${stamp}@nargiz-motors.az`,
    });
    await fillAndPublishDealerListing(page, { price: '48888', mileage: '45600' });
    const stock = await getMyLatestListing(page, 'dashboard');
    await adminApproveListing(admin.page, stock.id);

    await page.goto(`/elanlar/${stock.slug}`);
    await expect(page.getByTestId('listing-detail-badges').getByText('Rəsmi', { exact: true })).toBeVisible();
    await expect(page.getByText('Rəsmi nümayəndə')).toBeVisible();

    await page.goto(`/en/elanlar/${stock.slug}`);
    await expect(page.getByTestId('listing-detail-badges').getByText('Official', { exact: true })).toBeVisible();
    await expect(page.getByText('Official representative')).toBeVisible();

    await page.goto(`/ru/elanlar/${stock.slug}`);
    await expect(page.getByTestId('listing-detail-badges').getByText('Официальный', { exact: true })).toBeVisible();
    await expect(page.getByText('Официальный представитель')).toBeVisible();
    await runInquiryReplyManyMessagesAndSold(page, browser, admin.page, stock);
    await admin.context.close();
  });

  test('private seller listing has no business chip and no dealer card', async ({ page, browser }) => {
    await authenticateBuyer(page);
    await page.goto('/elanlar/yarat');
    await fillAndPublishListing(page);
    const listing = await getMyLatestListing(page, 'account');

    const admin = await openAdmin(browser);
    await adminApproveListing(admin.page, listing.id);
    await expectPublicIdentity(page, listing.slug, { chip: null });
    await runInquiryReplyManyMessagesAndSold(page, browser, admin.page, listing, 'account');
    await admin.context.close();
  });
});

async function submitApplication(
  page: Page,
  input: {
    company: string;
    stamp: number;
    official: boolean;
    operatesSalon: boolean;
    makes?: string[];
    email?: string;
  },
): Promise<void> {
  const payload: ApplicationInput = {
    type: 'SHOWROOM',
    operatesSalon: input.operatesSalon,
    official: input.official,
    companyName: input.company,
    taxId: '1401234561',
    notes: 'Bakıda avtomobil satışı və servisi.',
    makes: input.makes,
    firstName: 'Rauf',
    lastName: 'Əliyev',
    email: input.email ?? `deep.${input.stamp}@nargiz-motors.az`,
  };
  await submitBusinessApplication(page, payload);
}

async function openAdmin(browser: Browser): Promise<{ context: Awaited<ReturnType<Browser['newContext']>>; page: Page }> {
  const context = await browser.newContext({ baseURL: 'http://localhost:3001' });
  const page = await context.newPage();
  await loginAsAdmin(page);
  return { context, page };
}

async function expectPublicIdentity(
  page: Page,
  slug: string,
  expected: {
    chip: 'Rəsmi' | 'Salon' | 'Sifarişlə' | null;
    dealerName?: string;
    officialCard?: boolean;
  },
): Promise<void> {
  await expect(async () => {
    const res = await page.request.get(`/api/cars/slug/${slug}`);
    expect(res.ok(), `public listing ${res.status()}: ${await res.text()}`).toBeTruthy();
    const car = await res.json() as {
      status?: string;
      isOfficial?: boolean;
      hasShowroom?: boolean;
      availableByOrder?: boolean;
    };
    expect(car.status).toBe('ACTIVE');
    if (expected.chip === 'Rəsmi') {
      expect(car.isOfficial).toBe(true);
      expect(Boolean(car.availableByOrder)).toBe(false);
    } else if (expected.chip === 'Salon') {
      expect(car.hasShowroom).toBe(true);
      expect(Boolean(car.isOfficial)).toBe(false);
      expect(Boolean(car.availableByOrder)).toBe(false);
    } else if (expected.chip === 'Sifarişlə') {
      expect(car.availableByOrder).toBe(true);
    } else {
      expect(Boolean(car.hasShowroom)).toBe(false);
      expect(Boolean(car.availableByOrder)).toBe(false);
      expect(Boolean(car.isOfficial)).toBe(false);
    }
  }).toPass({ timeout: 30000 });

  await page.goto(`/elanlar/${slug}`);
  // Chip text also appears on similar-listing cards from earlier tests — only this
  // listing's own header badges count as its identity.
  const identity = page.getByTestId('listing-detail-badges');
  if (expected.chip === 'Rəsmi') {
    await expect(identity.getByText('Rəsmi', { exact: true })).toBeVisible();
    await expect(identity.getByText('Sifarişlə', { exact: true })).toHaveCount(0);
  } else if (expected.chip === 'Sifarişlə') {
    await expect(identity.getByText('Sifarişlə', { exact: true })).toBeVisible();
    await expect(identity.getByText('Rəsmi', { exact: true })).toHaveCount(0);
  } else {
    await expect(identity.getByText('Rəsmi', { exact: true })).toHaveCount(0);
    await expect(identity.getByText('Sifarişlə', { exact: true })).toHaveCount(0);
  }

  if (expected.chip === 'Salon') {
    const res = await page.request.get(`/api/cars/slug/${slug}`);
    const car = await res.json() as { price?: number; make?: string };
    const price = String(Math.round(Number(car.price)));
    const make = encodeURIComponent(String(car.make ?? ''));
    await page.goto(`/elanlar?make=${make}&priceMin=${price}&priceMax=${price}&sort=createdAt,desc`);
    const grouped = price.replace(/(\d)(?=(\d{3})+$)/g, '$1[\\u00a0\\s]*');
    const catalogCard = page.locator('article').filter({ hasText: new RegExp(grouped) }).first();
    await expect(catalogCard).toBeVisible({ timeout: 20000 });
    await expect(catalogCard.getByText('Salon', { exact: true })).toBeVisible();
    await page.goto(`/elanlar/${slug}`);
  }

  if (expected.dealerName) {
    await expect(page.getByText(expected.dealerName).first()).toBeVisible();
    if (expected.officialCard) {
      await expect(page.getByText('Rəsmi nümayəndə')).toBeVisible();
    } else {
      await expect(page.getByText('Rəsmi nümayəndə')).toHaveCount(0);
    }
  } else {
    await expect(page.getByText('Rəsmi nümayəndə')).toHaveCount(0);
  }
}

async function runInquiryReplyManyMessagesAndSold(
  dealerPage: Page,
  browser: Browser,
  adminPage: Page,
  listing: { id: number; slug: string },
  listingsPath: 'dashboard' | 'account' = 'dashboard',
): Promise<void> {
  const buyerContext = await browser.newContext({ baseURL: 'http://localhost:3000' });
  const buyer = await buyerContext.newPage();
  await authenticateBuyer(buyer);
  const csrf = await buyer.request.get('/api/auth/csrf');
  const start = await csrf.json() as { headerName: string; token: string };
  const created = await buyer.request.post(`/api/cars/${listing.id}/inquiries`, {
    headers: { [start.headerName]: start.token },
    data: { message: 'Salam, bu maşın hələ satılırmı?' },
  });
  expect(created.ok(), `create inquiry ${created.status()}: ${await created.text()}`).toBeTruthy();
  const thread = await created.json() as { id: number };
  expect(thread.id).toBeTruthy();

  await buyer.goto(`/elanlar/${listing.slug}`);
  await buyer.getByRole('button', { name: 'Mesaj', exact: true }).click();
  await expect(buyer.getByText('Salam, bu maşın hələ satılırmı?')).toBeVisible();
  for (let i = 2; i <= 16; i += 1) {
    const csrf = await buyer.request.get('/api/auth/csrf');
    const fresh = await csrf.json() as { headerName: string; token: string };
    const sent = await buyer.request.post(`/api/inquiries/${thread.id}/messages`, {
      headers: { [fresh.headerName]: fresh.token },
      data: { message: `Alıcı mesajı ${i}` },
    });
    expect(sent.ok(), `buyer message ${i} ${sent.status()}: ${await sent.text()}`).toBeTruthy();
  }

  await buyer.goto(`/elanlar/${listing.slug}`);
  await buyer.getByRole('button', { name: 'Mesaj', exact: true }).click();
  await expect(buyer.getByText('Alıcı mesajı 16')).toBeVisible({ timeout: 15000 });
  const scroller = buyer.locator('[data-chat-scroll]');
  await expect(scroller).toBeVisible();
  const overflow = await scroller.evaluate((el) => el.scrollHeight > el.clientHeight);
  expect(overflow).toBe(true);
  await expect(buyer.getByText('Salam, bu maşın hələ satılırmı?')).toBeVisible();

  await dealerPage.goto('/dashboard/inquiries');
  await dealerPage.locator('aside ul li button').first().click();
  const dealerComposer = dealerPage.getByRole('textbox', { name: 'Mesaj' });
  await expect(dealerComposer).toBeVisible({ timeout: 15000 });
  await dealerComposer.fill('Bəli, hələ satılır.');
  await dealerPage.getByRole('button', { name: 'Göndər' }).click();
  await expect(dealerPage.getByText('Bəli, hələ satılır.')).toBeVisible();
  await expect(dealerPage.getByText('Alıcı mesajı 16')).toBeVisible();

  await buyer.goto(`/elanlar/${listing.slug}`);
  await buyer.getByRole('button', { name: 'Mesaj', exact: true }).click();
  await expect(buyer.getByText('Bəli, hələ satılır.')).toBeVisible({ timeout: 20000 });
  await buyerContext.close();

  await dealerPage.goto(listingsPath === 'account' ? '/account' : '/dashboard/listings');
  const listingRow = dealerPage.locator('li').filter({ has: dealerPage.locator(`a[href*="${listing.id}-"]`) });
  await listingRow.getByRole('button', { name: 'Əməliyyatlar' }).click();
  await dealerPage.getByRole('menuitem', { name: 'Satılıb' }).click();
  await dealerPage.getByRole('dialog').getByRole('button', { name: 'Satılıb' }).click();
  await expect(dealerPage.getByText('Elan satılıb kimi işarələndi')).toBeVisible({ timeout: 15000 });

  const publicRes = await adminPage.request.get(`/api/cars/slug/${listing.slug}`);
  expect(publicRes.ok()).toBeTruthy();
  expect((await publicRes.json() as { status?: string }).status).toBe('SOLD');

  await dealerPage.goto(`/elanlar/${listing.slug}`);
  await expect(dealerPage.getByText('Bu elan aktual deyil').or(dealerPage.getByText('Avtomobil artıq satışda deyil'))).toBeVisible();
}
