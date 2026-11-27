import { test, expect } from '@playwright/test';
import { loadManifest, manifestExists, type RealCompany } from './helpers/realBusinessFlow';
import {
  adminApplicationRow, adminApproveListingInQueue, adminApproveSalon, adminContext, csrf, invite, listingBadges,
  openApplicationForm, openSalonSection, phoneOf, publishDealerListing, replyInInbox, run, sessions, shot, userContext,
} from './helpers/dealerFlow';

/**
 * Dealer-flow audit 2026-11-14 (docs/BUSINESS_FLOW.md §16) — a real applicant and a real admin in
 * the browser, with real salon data and photos (the local, gitignored real-dealer set built by
 * scripts/prep-qa-real-photos.py). Every optional field is tried empty and filled; every decision
 * is tried both ways.
 *
 * Stand only: scripts/e2e/stack.sh up (SMS off, OTP code echoed), E2E_PUBLIC_URL / E2E_ADMIN_URL.
 * Run: `npm run test:dealer-audit --workspace=@cars/e2e` (docs/E2E_STRATEGY.md). Every run makes its
 * own phones and salon names, so it can be repeated on the same stand without a reset.
 */
test.describe.serial('dealer flow audit — real applicant, real admin, real salon data', () => {
  test.skip(!manifestExists(), 'real-dealer photo set not prepared (scripts/prep-qa-real-photos.py)');
  test.setTimeout(20 * 60_000);

  let berlin: RealCompany;
  let eurocar: RealCompany;
  const berlinName = () => `${berlin.companyName} ${run}`;
  const eurocarName = () => `${eurocar.companyName} ${run}`;
  const berlinOwner = phoneOf(1);
  const eurocarOwner = phoneOf(2);

  test.beforeAll(() => {
    const manifest = loadManifest();
    berlin = manifest.showroom;
    eurocar = manifest.importer;
  });

  test('A1–A2: empty form and "Rəsmi" without a make stay on the form; the server refuses it too', async ({ browser }) => {
    const { ctx, page } = await userContext(browser, berlinOwner);
    await openApplicationForm(page);

    await page.getByRole('button', { name: 'Müraciəti göndər' }).click();
    await expect(page.getByText('Bu sahə tələb olunur').first()).toBeVisible();
    await shot(page, 'a1-empty-form');

    await page.getByLabel(/^Müraciət edən şəxsin adı/).fill('Rauf Məmmədov');
    await page.getByLabel(/^Şirkət adı/).fill(berlinName());
    await page.getByLabel('Rəsmi nümayəndəyəm (Distributor)').check();
    await page.getByRole('button', { name: 'Müraciəti göndər' }).click();
    await expect(page.getByText('Bu sahə tələb olunur')).toBeVisible();
    await shot(page, 'a2-official-without-make');

    // the same request straight to the API (an old or hand-made client) — 400 since 2026-11-14
    const res = await page.request.post('/api/dealers/me/business-application', {
      headers: await csrf(page),
      data: { applicantName: 'Rauf Məmmədov', companyName: berlinName(), officialRequested: true, makes: [], documents: [] },
    });
    expect(res.status()).toBe(400);
    expect((await res.json()).code).toBe('business_application.makes_required');
    await ctx.close();
  });

  test('A3: a minimal application (no optional field) is rejected by the admin with a reason the applicant sees', async ({ browser }) => {
    const { ctx, page } = await userContext(browser, berlinOwner);
    await openApplicationForm(page);
    await page.getByLabel(/^Müraciət edən şəxsin adı/).fill('Rauf Məmmədov');
    await page.getByLabel(/^Şirkət adı/).fill(berlinName());
    await page.getByRole('button', { name: 'Müraciəti göndər' }).click();
    await expect(page.getByText('Müraciət göndərilib')).toBeVisible({ timeout: 30_000 });
    await shot(page, 'a3-minimal-pending');

    const { ctx: actx, page: admin } = await adminContext(browser);
    const row = await adminApplicationRow(admin, berlinName());
    await row.getByTitle('Rədd et').click();
    const dialog = admin.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await shot(admin, 'a3-admin-reject-dialog');
    const reason = 'Ünvan və əlaqə nömrəsi yoxdur, salonun şəkillərini əlavə edin.';
    await dialog.getByRole('textbox').fill('qısa');
    // a reason under 10 characters cannot be sent — the applicant must learn what to fix
    await expect(dialog.getByRole('button', { name: 'Rədd et' }).last()).toBeDisabled();
    await dialog.getByRole('textbox').fill(reason);
    await dialog.getByRole('button', { name: 'Rədd et' }).last().click();
    await expect(admin.getByRole('row', { name: new RegExp(berlinName()) })).toHaveCount(0, { timeout: 30_000 });
    await shot(admin, 'a3-admin-after-reject');

    await page.reload();
    await expect(page.getByText('Müraciət imtina edildi')).toBeVisible({ timeout: 30_000 });
    await expect(page.getByText(reason)).toBeVisible();
    await shot(page, 'a3-applicant-sees-reason');
    await actx.close();
    await ctx.close();
  });

  test('A4: re-application with every optional field (real logo, cover, phones, address, hours, about, services, Rəsmi + BMW) is approved', async ({ browser }) => {
    const { ctx, page } = await userContext(browser, berlinOwner);
    await openApplicationForm(page);
    await page.getByLabel(/^Müraciət edən şəxsin adı/).fill('Rauf Məmmədov');
    await page.getByLabel('Rəsmi nümayəndəyəm (Distributor)').check();
    await page.getByPlaceholder('Marka yazın…').fill('BMW');
    await page.getByRole('option', { name: 'BMW', exact: true }).or(page.getByRole('button', { name: 'BMW', exact: true })).first().click();
    await page.getByLabel(/^Şirkət adı/).fill(berlinName());
    await page.getByLabel(/^Avtosalonun əlaqə nömrəsi/).fill('0552001020');
    await page.getByLabel(/^WhatsApp nömrəsi/).fill('0552001020');
    await page.getByLabel(/^Veb sayt/).fill('https://berlinavto.az');
    await page.getByLabel(/^E-poçt/).fill(`salon-${run}@berlinavto.az`);
    await page.getByPlaceholder(/Şəhər, küçə|ünvan/i).first().fill(berlin.address);
    await page.getByRole('button', { name: 'Əlavə et' }).first().click();

    await page.getByRole('button', { name: /Ətraflı/ }).click();
    await page.getByLabel(/^Haqqında/).fill('Almaniyadan premium avtomobillər, rəsmi BMW nümayəndəsi.');
    const files = page.locator('input[type="file"]');
    await files.nth(0).setInputFiles(berlin.logo);
    // a PNG saved as .jpg, as the source serves it — the bytes decide (2026-11-15)
    await files.nth(1).setInputFiles(berlin.cover);
    await expect(page.getByText('Dəstəklənməyən fayl formatı')).toHaveCount(0);
    await page.getByLabel('Kreditlə satış').check();
    await page.getByLabel('Trade-in').check();
    await shot(page, 'a4-full-form');

    await page.getByRole('button', { name: 'Müraciəti göndər' }).click();
    await expect(page.getByText('Müraciət göndərilib')).toBeVisible({ timeout: 60_000 });
    const sent = await (await page.request.get('/api/dealers/me/business-application')).json();
    expect(sent.logoUrl, 'the real logo reached the application').toBeTruthy();
    expect(sent.coverPhotoUrls?.length, 'the real cover reached the application').toBe(1);
    expect(sent.makes).toEqual(['BMW']);
    expect(sent.officialRequested).toBe(true);

    const { ctx: actx, page: admin } = await adminContext(browser);
    const row = await adminApplicationRow(admin, berlinName());
    await row.getByTitle('Bax').click();
    const detail = admin.getByRole('dialog');
    await expect(detail).toContainText('BMW');
    await expect(detail).toContainText(berlin.address);
    await shot(admin, 'a4-admin-detail');
    await detail.getByRole('button', { name: /^Təsdiqlə$/ }).click();
    await expect(admin.getByRole('row', { name: new RegExp(berlinName()) })).toHaveCount(0, { timeout: 30_000 });

    // decided once: a second approve or a late reject is refused (409), nothing changes
    const appId = (await (await page.request.get('/api/dealers/me/business-application')).json()).id;
    for (const action of ['approve', 'reject']) {
      const res = await admin.request.patch(`/api/admin/business-applications/${appId}/${action}`, {
        headers: await csrf(admin),
        data: action === 'reject' ? { reason: 'Gec gələn imtina cəhdi' } : {},
      });
      expect(res.status(), action).toBe(409);
      expect((await res.json()).code).toBe('business_application.not_pending');
    }

    await page.reload();
    await expect(page.getByText(/Müraciətiniz təsdiqləndi|Siz artıq biznes hesabına sahibsiniz/)).toBeVisible({ timeout: 30_000 });
    await shot(page, 'a4-applicant-approved');
    await actx.close();
    await ctx.close();
  });

  test('A5: a salon with no optional field — no logo, cover or salon phone — is approved and published by its owner', async ({ browser }) => {
    const { ctx, page } = await userContext(browser, eurocarOwner);
    await openApplicationForm(page);
    await page.getByLabel(/^Müraciət edən şəxsin adı/).fill('Elnur Quliyev');
    await page.getByLabel(/^Şirkət adı/).fill(eurocarName());
    await page.getByRole('button', { name: 'Müraciəti göndər' }).click();
    await expect(page.getByText('Müraciət göndərilib')).toBeVisible({ timeout: 30_000 });

    const { ctx: actx, page: admin } = await adminContext(browser);
    const row = await adminApplicationRow(admin, eurocarName());
    await row.getByTitle('Təsdiqlə').click(); // the row action: approve, leave unpublished
    await expect(admin.getByRole('row', { name: new RegExp(eurocarName()) })).toHaveCount(0, { timeout: 30_000 });

    // the owner publishes — before 2026-11-14 the button never showed without a logo and a cover
    await page.goto('/dashboard/verification');
    await page.getByRole('button', { name: 'Aktiv et' }).first().click({ timeout: 60_000 });
    await expect(page.getByRole('button', { name: 'Deaktiv et' })).toBeVisible({ timeout: 30_000 });
    await shot(page, 'a5-owner-published-without-logo');
    const salon = await (await page.request.get('/api/dealers/me/salon')).json();
    expect(salon.salonStatus).toBe('ACTIVE');
    const pub = await (await page.request.get(`/api/dealers/${salon.dealerId}`)).json();
    expect(pub.phone).toBe(eurocarOwner); // the login phone stands in, it is not stored as the salon's
    expect(pub.verified).toBe(false); // published is not "verified"
    await actx.close();
    await ctx.close();
  });

  test('A6: the admin approves with "publish now" — the salon is live at once', async ({ browser }) => {
    const phone = phoneOf(6);
    const name = `Express Avto ${run}`;
    const { ctx, page } = await userContext(browser, phone);
    await openApplicationForm(page);
    await page.getByLabel(/^Müraciət edən şəxsin adı/).fill('Aynur Həsənova');
    await page.getByLabel(/^Şirkət adı/).fill(name);
    await page.getByLabel(/^Avtosalonun əlaqə nömrəsi/).fill('0702003040');
    await page.getByRole('button', { name: 'Müraciəti göndər' }).click();
    await expect(page.getByText('Müraciət göndərilib')).toBeVisible({ timeout: 30_000 });

    const { ctx: actx, page: admin } = await adminContext(browser);
    const row = await adminApplicationRow(admin, name);
    await row.getByTitle('Bax').click();
    const detail = admin.getByRole('dialog');
    await detail.getByLabel('Təsdiqlə və dərhal yayımla').check();
    await shot(admin, 'a6-admin-publish-now');
    await detail.getByRole('button', { name: /^Təsdiqlə$/ }).click();
    await expect(admin.getByRole('row', { name: new RegExp(name) })).toHaveCount(0, { timeout: 30_000 });
    const salon = await (await page.request.get('/api/dealers/me/salon')).json();
    expect(salon.salonStatus).toBe('ACTIVE');
    const pub = await (await page.request.get(`/api/dealers/${salon.dealerId}`)).json();
    expect(pub.phone).toBe('+994702003040');
    await actx.close();
    await ctx.close();
  });

  const ids: Record<string, number> = {};

  test('B1: both salons go live; the Rəsmi dealer and the regular dealer list real cars', async ({ browser }) => {
    test.setTimeout(20 * 60_000);
    const b = await userContext(browser, berlinOwner);
    await b.page.goto('/dashboard/verification');
    await b.page.getByRole('button', { name: 'Aktiv et' }).click();
    await expect(b.page.getByRole('button', { name: 'Deaktiv et' })).toBeVisible({ timeout: 30_000 });
    await shot(b.page, 'b1-berlin-live');
    const salon = await (await b.page.request.get('/api/dealers/me/salon')).json();
    expect(salon.published.logoUrl, 'the real logo from the application').toBeTruthy();
    expect(salon.published.coverPhotoUrls.length, 'the real cover from the application').toBe(1);

    const [bmw, , ] = berlin.listings;
    ids.bmw = await publishDealerListing(b.page, { make: 'BMW', model: bmw.model, photos: bmw.photos, price: bmw.price, mileage: bmw.mileage });
    const camry = berlin.listings[2];
    ids.toyota = await publishDealerListing(b.page, { make: 'Toyota', model: camry.model, photos: camry.photos.slice(0, 5), price: camry.price, mileage: 1000 });
    await shot(b.page, 'b1-berlin-listings-created');

    const e = await userContext(browser, eurocarOwner);
    const [fiesta, , outlander] = eurocar.listings;
    ids.ford = await publishDealerListing(e.page, { make: 'Ford', model: fiesta.model, photos: fiesta.photos, price: fiesta.price, mileage: fiesta.mileage });
    ids.order = await publishDealerListing(e.page, { make: 'Mitsubishi', model: outlander.model, photos: outlander.photos.slice(0, 7), price: outlander.price, mileage: 0, byOrder: true });

    const { ctx: actx, page: admin } = await adminContext(browser);
    for (const id of Object.values(ids)) await adminApproveListingInQueue(admin, id);
    await shot(admin, 'b1-admin-queue-after');
    await actx.close();
    await b.ctx.close();
    await e.ctx.close();
  });

  test('B2: Rəsmi only on the make named in the application; Salon / Sifarişlə on the rest — on the public pages', async ({ browser }) => {
    test.setTimeout(20 * 60_000); // the stand runs next dev: every public page compiles on its first hit
    const ctx = await browser.newContext({ storageState: { cookies: [], origins: [] } });
    const page = await ctx.newPage();
    const bmw = await listingBadges(page, ids.bmw);
    const toyota = await listingBadges(page, ids.toyota);
    const ford = await listingBadges(page, ids.ford);
    const order = await listingBadges(page, ids.order);
    expect(bmw).toMatchObject({ official: true, showroom: true, byOrder: false });
    expect(toyota, 'Toyota was not named — before 2026-11-14 it was Rəsmi too').toMatchObject({ official: false, showroom: true });
    expect(ford).toMatchObject({ official: false, showroom: true });
    expect(order).toMatchObject({ official: false, showroom: false, byOrder: true });

    // detail page: the dealer card's "Rəsmi nümayəndə" seal only on the granted make
    await page.goto(`/elanlar/${bmw.slug}`);
    await expect(page.getByText('Rəsmi nümayəndə').first()).toBeVisible({ timeout: 60_000 });
    await shot(page, 'b2-public-bmw-official');
    await page.goto(`/elanlar/${toyota.slug}`);
    await expect(page.getByText(berlinName()).first()).toBeVisible({ timeout: 60_000 });
    await expect(page.getByText('Rəsmi nümayəndə'), 'an official BMW dealer is not Toyota\'s representative').toHaveCount(0);
    await expect(page.getByText('Salon', { exact: true }).first()).toBeVisible();
    await shot(page, 'b2-public-toyota-salon');
    // the salon's public page: listing cards carry the stickers
    const salonSlug = (await (await page.request.get(`/api/cars/${ids.bmw}`)).json()).dealerSlug;
    await page.goto(`/avtosalonlar/${salonSlug}`);
    // the listing cards are <article>s nested inside the salon's own <article> — take the innermost
    const card = (slug: string) => page.locator('article:not(:has(article))').filter({ has: page.locator(`a[href*="${slug}"]`) }).first();
    const bmwCard = card(bmw.slug);
    const toyotaCard = card(toyota.slug);
    await bmwCard.scrollIntoViewIfNeeded();
    await expect(bmwCard).toBeVisible({ timeout: 60_000 });
    await expect(bmwCard.getByText('Rəsmi', { exact: true })).toBeVisible();
    await expect(toyotaCard.getByText('Rəsmi', { exact: true })).toHaveCount(0);
    await expect(toyotaCard.getByText('Salon', { exact: true })).toBeVisible();
    await shot(page, 'b2-public-salon-page');
    await page.goto(`/elanlar/${order.slug}`);
    await expect(page.getByText('Sifarişlə', { exact: true }).first()).toBeVisible({ timeout: 60_000 });
    await shot(page, 'b2-public-order');
    await ctx.close();
  });

  test('B3: the admin revokes the BMW grant in the brand modal — Rəsmi goes and stays gone after re-publishing', async ({ browser }) => {
    const { ctx: actx, page: admin } = await adminContext(browser);
    await admin.goto('/avtosalonlar');
    const row = admin.getByRole('row', { name: new RegExp(berlinName()) });
    await expect(row).toBeVisible({ timeout: 30_000 });
    await row.getByTitle('Marka səlahiyyətləri').click();
    const dialog = admin.getByRole('dialog');
    await expect(dialog).toContainText('BMW');
    await shot(admin, 'b3-brand-modal');
    await dialog.getByRole('button', { name: 'Ləğv et' }).first().click();
    const confirm = admin.getByRole('dialog').filter({ hasText: 'elanlar yerində qalır' });
    await expect(confirm, 'the confirmation says the listings stay — only the badge goes').toBeVisible();
    await shot(admin, 'b3-revoke-confirm');
    await confirm.getByRole('button', { name: 'Ləğv et' }).last().click();
    await expect.poll(async () => (await listingBadges(admin, ids.bmw)).official, { timeout: 30_000 }).toBe(false);
    await shot(admin, 'b3-after-revoke');

    const b = await userContext(browser, berlinOwner);
    await b.page.goto('/dashboard/verification');
    await b.page.getByRole('button', { name: 'Deaktiv et' }).click();
    const sure = b.page.getByRole('dialog');
    if (await sure.count()) await sure.getByRole('button', { name: /Deaktiv et|Təsdiqlə|Bəli/ }).last().click();
    await expect(b.page.getByRole('button', { name: 'Aktiv et' })).toBeVisible({ timeout: 30_000 });
    await b.page.getByRole('button', { name: 'Aktiv et' }).click();
    await expect(b.page.getByRole('button', { name: 'Deaktiv et' })).toBeVisible({ timeout: 30_000 });
    expect((await listingBadges(b.page, ids.bmw)).official, 'activation put a revoked make back before 2026-11-14').toBe(false);
    await b.ctx.close();
    await actx.close();
  });

  const managerPhone = phoneOf(3);
  const staffPhone = phoneOf(4);
  const declinerPhone = phoneOf(5);

  test('C1: the owner invites a manager, a seller and someone who declines; they answer in their own sessions', async ({ browser }) => {
    test.setTimeout(20 * 60_000);
    const owner = await userContext(browser, berlinOwner);
    await invite(owner.page, managerPhone, 'Menecer');
    await invite(owner.page, staffPhone, 'Satıcı');
    await invite(owner.page, declinerPhone, 'Satıcı');
    await shot(owner.page, 'c1-owner-invitations');

    const decliner = await userContext(browser, declinerPhone);
    await decliner.page.goto('/devet');
    await expect(decliner.page.getByText(berlinName())).toBeVisible({ timeout: 30_000 });
    await decliner.page.getByRole('button', { name: 'İmtina et' }).click();
    await expect(decliner.page.getByText('Sizə açıq dəvət yoxdur.')).toBeVisible({ timeout: 30_000 });
    expect((await (await decliner.page.request.get('/api/auth/me')).json()).role).toBe('BUYER');

    for (const phone of [managerPhone, staffPhone]) {
      const m = await userContext(browser, phone);
      await m.page.goto('/devet');
      await expect(m.page.getByText(berlinName())).toBeVisible({ timeout: 30_000 });
      await m.page.getByRole('button', { name: 'Qəbul et' }).click();
      await m.page.waitForURL(/\/dashboard/, { timeout: 60_000 });
      sessions.delete(phone); // the role changed — sign the cached client state in again next time
      sessions.set(phone, await m.ctx.storageState());
      await m.ctx.close();
    }

    await owner.page.reload();
    await expect(owner.page.locator('[data-testid^="member-"]')).toHaveCount(3, { timeout: 30_000 });
    await expect(owner.page.locator('[data-testid^="invitation-"]')).toHaveCount(0);
    await shot(owner.page, 'c1-owner-team');
    await decliner.ctx.close();
    await owner.ctx.close();
  });

  test('C2: what each role may do — a seller lists and edits but cannot delete, run bulk actions or touch the salon profile', async ({ browser }) => {
    const staff = await userContext(browser, staffPhone);
    await staff.page.goto('/dashboard/listings');
    await expect(staff.page.locator('[data-testid^="listing-row-"]').first()).toBeVisible({ timeout: 60_000 });
    await expect(staff.page.getByLabel('Hamısını seç')).toHaveCount(0);
    await shot(staff.page, 'c2-staff-listings');
    const del = await staff.page.request.delete(`/api/cars/${ids.toyota}`, { headers: await csrf(staff.page) });
    expect(del.status()).toBe(403);
    expect((await del.json()).code).toBe('dealer.permission_denied');
    const salonEdit = await staff.page.request.put('/api/dealers/me/salon', { headers: await csrf(staff.page), data: { website: 'https://x.az' } });
    expect(salonEdit.status()).toBe(403);
    expect((await salonEdit.json()).code).toBe('dealer.permission_denied');
    const bump = await staff.page.request.post(`/api/cars/${ids.toyota}/bump`, { headers: await csrf(staff.page) });
    // WORK is allowed for a seller; 429 = the 24 h cooldown of a listing published minutes ago
    expect([200, 429], await bump.text()).toContain(bump.status());
    await staff.ctx.close();
  });

  test('C3: the manager sets a new real logo they uploaded themselves; the admin approves the change', async ({ browser }) => {
    test.setTimeout(20 * 60_000);
    const m = await userContext(browser, managerPhone);
    await m.page.goto('/dashboard/verification');
    await expect(m.page.getByLabel(/^Şirkət adı/)).toBeVisible({ timeout: 60_000 });
    await expect(m.page.getByRole('button', { name: 'Deaktiv et' }), 'taking the salon offline is the owner\'s call').toHaveCount(0);
    const logoInput = m.page.locator('input[type="file"]');
    await openSalonSection(m.page, 'Loqo və cover', logoInput);
    // a logo is already there (max 1): the manager removes it, then picks a different real logo
    await m.page.getByRole('button', { name: 'Sil' }).first().click();
    await logoInput.first().setInputFiles(eurocar.logo); // also a PNG saved as .jpg
    await expect(m.page.getByText('Yüklənir…')).toHaveCount(0, { timeout: 60_000 });
    await m.page.getByRole('button', { name: /Təsdiqə göndər/ }).click();
    await expect.poll(async () => (await (await m.page.request.get('/api/dealers/me/salon')).json()).profileChangeStatus,
      { timeout: 60_000, message: 'the manager\'s change reached the admin' }).toBe('PENDING');
    await expect(m.page.getByRole('alert').filter({ hasText: /xəta|səhv|icazə|rolunuz/i })).toHaveCount(0);
    await shot(m.page, 'c3-manager-logo-submitted');
    const pending = await (await m.page.request.get('/api/dealers/me/salon')).json();
    expect(pending.pending.logoUrl).toBeTruthy();
    expect(pending.pending.logoUrl).not.toBe(pending.published.logoUrl);

    const { ctx: actx, page: admin } = await adminContext(browser);
    await adminApproveSalon(admin, berlinName());
    const after = await (await m.page.request.get('/api/dealers/me/salon')).json();
    expect(after.published.logoUrl).toBe(pending.pending.logoUrl);
    await actx.close();
    await m.ctx.close();
  });

  test('D1: different buyers message the Rəsmi and the regular dealer; the salon answers, stages and notes them', async ({ browser }) => {
    test.setTimeout(20 * 60_000);
    const buyers = [phoneOf(11), phoneOf(12), phoneOf(13)];
    const targets: Array<[string, number, string]> = [
      [buyers[0], ids.bmw, 'Salam, BMW 320 hələ satılırmı? Kredit mümkündür?'],
      [buyers[1], ids.bmw, 'Trade-in ilə almaq istəyirəm, baxmağa nə vaxt gəlim?'],
      [buyers[2], ids.ford, 'Ford Fiesta-nın son qiyməti nədir?'],
    ];
    for (const [phone, carId, text] of targets) {
      const b = await userContext(browser, phone);
      const { slug } = await listingBadges(b.page, carId);
      await b.page.goto(`/elanlar/${slug}`);
      // a phone reveal for the statistics: the masked number is the button on the detail page
      const reveal = b.page.waitForResponse((r) => r.url().includes('/contact-phone'), { timeout: 60_000 }).catch(() => null);
      await b.page.getByRole('button', { name: /\+994\s?•+/ }).first().click({ timeout: 120_000 });
      await reveal;
      await b.page.getByRole('button', { name: 'Mesaj', exact: true }).first().click();
      await b.page.getByRole('textbox', { name: 'Mesaj' }).fill(text);
      await b.page.getByRole('button', { name: 'Mesajı göndər' }).click();
      await expect(b.page.getByText('Sorğunuz göndərildi!')).toBeVisible({ timeout: 30_000 });
      await shot(b.page, `d1-buyer-${phone.slice(-4)}-sent`);
      await b.ctx.close();
    }

    // the Rəsmi salon's seller answers the first buyer; the manager stages the second with a note
    const staff = await userContext(browser, staffPhone);
    await replyInInbox(staff.page, /BMW 320 hələ satılırmı/, 'Bəli, satılır. Kredit 20% ilkin ödənişlə mümkündür.');
    await shot(staff.page, 'd1-staff-replied');
    await staff.ctx.close();

    const m = await userContext(browser, managerPhone);
    await m.page.goto('/dashboard/inquiries');
    await m.page.getByRole('button', { name: /Trade-in ilə almaq/ }).first().click({ timeout: 60_000 });
    await expect(m.page.getByRole('log', { name: 'Söhbət' }).getByText(/Trade-in ilə almaq/)).toBeVisible({ timeout: 60_000 });
    const bar = m.page.getByTestId('dealer-inquiry-bar');
    await bar.getByLabel('Mərhələ').selectOption('NEGOTIATING');
    const note = bar.getByPlaceholder('Məs. cümə günü baxmağa gələcək');
    await note.fill('Şənbə saat 11-də baxmağa gələcək');
    await note.blur();
    await expect(bar.getByRole('status')).toHaveText('Saxlanıldı', { timeout: 30_000 });
    await shot(m.page, 'd1-manager-staged');
    await m.ctx.close();

    // the first buyer sees the salon's answer in their own inbox
    const first = await userContext(browser, buyers[0]);
    await first.page.goto('/account/inquiries');
    // the conversation row previews the latest message — now the salon's answer — so find it by the salon
    await first.page.getByRole('button', { name: new RegExp(berlinName()) }).first().click({ timeout: 60_000 });
    await expect(first.page.getByRole('log', { name: 'Söhbət' }).getByText('Bəli, satılır. Kredit 20% ilkin ödənişlə mümkündür.')).toBeVisible({ timeout: 60_000 });
    await shot(first.page, 'd1-buyer-sees-answer');
    await first.ctx.close();

    // the regular dealer answers its buyer
    const e = await userContext(browser, eurocarOwner);
    await replyInInbox(e.page, /Ford Fiesta-nın son qiyməti/, 'Son qiymət 11 500 AZN-dir.');
    await e.ctx.close();
  });

  test('E1: the owner sees the views, phone reveals and messages in the statistics', async ({ browser }) => {
    const o = await userContext(browser, berlinOwner);
    await o.page.goto('/dashboard');
    await expect(o.page.getByTestId('activity-views')).toBeVisible({ timeout: 60_000 });
    const num = async (key: string) => Number((await o.page.getByTestId(`activity-${key}`).innerText()).match(/\d[\d\s]*/g)?.map((x) => x.replace(/\s/g, '')).find((x) => x.length) ?? '0');
    expect(await num('views')).toBeGreaterThanOrEqual(2);
    expect(await num('phoneReveals')).toBeGreaterThanOrEqual(2);
    expect(await num('inquiries')).toBeGreaterThanOrEqual(2);
    await shot(o.page, 'e1-owner-stats');
    await o.page.goto(`/dashboard/listings/${ids.bmw}/stats`);
    await expect(o.page.locator('tbody tr').first()).toBeVisible({ timeout: 60_000 });
    await shot(o.page, 'e1-bmw-daily-stats');
    await o.ctx.close();
  });

  test('F1: clearing a salon field — the admin rejects the change, the owner fixes it, the admin approves; the field is gone publicly', async ({ browser }) => {
    test.setTimeout(20 * 60_000);
    const o = await userContext(browser, berlinOwner);
    await o.page.goto('/dashboard/verification');
    await expect(o.page.getByLabel(/^Şirkət adı/)).toBeVisible({ timeout: 60_000 });
    await openSalonSection(o.page, 'Əlaqə və yerləşmə', o.page.getByLabel(/Veb sayt/));
    await openSalonSection(o.page, '^Haqqında', o.page.getByLabel(/^Haqqında/));
    const website = o.page.getByLabel(/Veb sayt/);
    await expect(website).toHaveValue('https://berlinavto.az', { timeout: 60_000 });
    await website.fill('');
    await o.page.getByLabel(/^Haqqında/).first().fill('qısa');
    await o.page.getByRole('button', { name: /Təsdiqə göndər/ }).click();
    await expect.poll(async () => (await (await o.page.request.get('/api/dealers/me/salon')).json()).profileChangeStatus, { timeout: 30_000 }).toBe('PENDING');

    const { ctx: actx, page: admin } = await adminContext(browser);
    await admin.goto('/avtosalonlar');
    await admin.getByRole('row', { name: new RegExp(berlinName()) }).getByTitle('Baxış').click();
    const review = admin.getByRole('dialog').first();
    await review.getByRole('button', { name: 'Rədd et' }).first().click();
    const rejectDialog = admin.getByRole('dialog').filter({ hasText: 'İmtina səbəbi' });
    await rejectDialog.getByRole('textbox').fill('Təsvir çox qısadır, salon haqqında ətraflı yazın.');
    await rejectDialog.getByRole('button', { name: 'Rədd et' }).last().click();
    await expect(admin.getByRole('dialog')).toHaveCount(0, { timeout: 30_000 });

    await o.page.reload();
    await expect(o.page.getByText('Təsvir çox qısadır, salon haqqında ətraflı yazın.').first()).toBeVisible({ timeout: 60_000 });
    await openSalonSection(o.page, 'Əlaqə və yerləşmə', o.page.getByLabel(/Veb sayt/));
    await openSalonSection(o.page, '^Haqqında', o.page.getByLabel(/^Haqqında/));
    await shot(o.page, 'f1-owner-sees-reject');
    await o.page.getByLabel(/^Haqqında/).first().fill('Almaniyadan premium avtomobillər, rəsmi BMW nümayəndəsi. Kredit və trade-in.');
    await expect(o.page.getByLabel(/Veb sayt/)).toHaveValue('');
    await o.page.getByRole('button', { name: /Təsdiqə göndər/ }).click();
    await expect.poll(async () => (await (await o.page.request.get('/api/dealers/me/salon')).json()).profileChangeStatus, { timeout: 30_000 }).toBe('PENDING');

    await adminApproveSalon(admin, berlinName());

    const salon = await (await o.page.request.get('/api/dealers/me/salon')).json();
    const pub = await (await o.page.request.get(`/api/dealers/slug/${salon.slug ?? salon.published.slug}`)).json();
    expect(pub.website ?? null, 'a cleared field used to stay forever').toBeNull();
    await actx.close();
    await o.ctx.close();
  });

  test('G1: the admin blocks the Rəsmi salon — its manager and seller can no longer act for it', async ({ browser }) => {
    const { ctx: actx, page: admin } = await adminContext(browser);
    await admin.goto('/avtosalonlar');
    await admin.getByRole('row', { name: new RegExp(berlinName()) }).getByTitle('Blokla').click();
    // wait for the block itself: the salon goes offline (READY) the moment it lands
    await expect(admin.getByText('Hazır').first()).toBeVisible({ timeout: 30_000 });
    await expect.poll(async () => (await admin.request.get(`/api/dealers/slug/${(await (await admin.request.get(`/api/cars/${ids.bmw}`)).json()).dealerSlug}`)).status(),
      { timeout: 30_000 }).toBe(404);
    await shot(admin, 'g1-admin-blocked');
    for (const phone of [managerPhone, staffPhone]) {
      const m = await userContext(browser, phone);
      const res = await m.page.request.post(`/api/cars/${ids.toyota}/bump`, { headers: await csrf(m.page) });
      expect(res.status(), await res.text()).toBe(403);
      const salon = await m.page.request.get('/api/dashboard/team');
      expect(salon.status()).toBe(403);
      expect((await salon.json()).code).toBe('dealer.disabled');
      await m.page.goto('/dashboard/team');
      await expect(m.page.getByText(/admin tərəfindən bloklanıb/)).toBeVisible({ timeout: 60_000 });
      await shot(m.page, `g1-member-${phone.slice(-4)}-blocked`);
      await m.ctx.close();
    }
    const pub = await admin.request.get(`/api/cars/${ids.bmw}`);
    expect((await pub.json()).isOfficial).toBe(false);
    await actx.close();
  });

  test('G2: the admin deletes the regular salon — its pages and listings are gone', async ({ browser }) => {
    const { ctx: actx, page: admin } = await adminContext(browser);
    const ford = await listingBadges(admin, ids.ford);
    await admin.goto('/avtosalonlar');
    await admin.getByRole('row', { name: new RegExp(eurocarName()) }).getByTitle('Sil').click();
    await admin.getByRole('dialog').getByRole('button', { name: 'Sil' }).last().click();
    await expect(admin.getByRole('row', { name: new RegExp(eurocarName()) })).toHaveCount(0, { timeout: 30_000 });
    expect((await admin.request.get(`/api/cars/${ids.ford}`)).status()).toBe(404);
    expect((await admin.request.get(`/api/cars/${ids.order}`)).status()).toBe(404);
    const visitor = await browser.newContext({ storageState: { cookies: [], origins: [] } });
    const vp = await visitor.newPage();
    const res = await vp.goto(`/elanlar/${ford.slug}`);
    // a real 404 (before 2026-11-15: "not found" with 200 — the detail loading boundary streamed
    // first), the cache purged on delete, kept out of the index
    expect(res?.status(), 'a deleted listing answers HTTP 404').toBe(404);
    await expect(vp).toHaveTitle(/tapılmadı/, { timeout: 60_000 });
    await expect(vp.locator('meta[name="robots"][content*="noindex"]').first()).toBeAttached();
    await expect(vp.getByText(/11[ .]?800/)).toHaveCount(0);
    await shot(vp, 'g2-deleted-listing-404');
    await visitor.close();
    await actx.close();
  });
});
