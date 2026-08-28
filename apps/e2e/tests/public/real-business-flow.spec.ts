import { test, expect } from '@playwright/test';
import { loginAsAdmin } from './helpers/adminAuth';
import {
  loadManifest,
  manifestExists,
  testPhone,
  authenticateAs,
  submitBusinessApplication,
  adminApproveBusinessApplication,
  refreshAndSeeApproved,
  submitSalonProfile,
  adminApproveSalonReview,
  adminGrantOrderListing,
  activateSalon,
} from './helpers/realBusinessFlow';

/**
 * Real-browser, real-data run of the Dealer APPLICATION PIPELINE: a buyer applies as a
 * salon (optionally ticking official dealer + makes) through the actual public form, an
 * admin approves through the actual admin SPA, and the dealer completes + submits its real
 * salon profile, gets that approved too, and self-activates.
 *
 * Real LISTINGS (some plain "Salon", some "Sifarişlə") are attached afterward via
 * scripts/qa-real-business-listings.py, not through this browser form — the manual
 * create-listing wizard uploads raw scraped photos as-is, and several source photos trip
 * our own WATERMARK/frame AI moderation (working as intended, not a bug — see
 * docs/QA_REAL_DATA_FINDINGS.md). The admin-import path's upload_images() already handles this
 * correctly and was proven reliable earlier this session, so listings reuse that instead of
 * re-solving the same problem through browser automation.
 *
 * Prereq: `python3 scripts/prep-qa-real-photos.py` (downloads real logo/cover photos into the
 * gitignored scripts/data/qa-real-photos/ — never committed). Run manually via
 * `npm run qa:real-business`, not part of the default `npm run e2e`.
 */
test.describe('real business application flow', () => {
  test.skip(!manifestExists(), 'Real-data manifest not found — run `npm run qa:real-business` locally (never available in CI, data is gitignored)');
  test.setTimeout(10 * 60 * 1000);

  test('Avtosalon: application -> admin approval -> salon profile -> Sifarişlə eligibility -> real listings', async ({ page, browser }) => {
    const manifest = loadManifest();
    const company = manifest.showroom;
    const phone = testPhone(company.companyName);
    const orderListing = company.listings.find((l) => l.availableByOrder)!;

    await authenticateAs(page, phone);
    await submitBusinessApplication(page, {
      type: 'SHOWROOM',
      companyName: company.companyName,
      taxId: '1234567890',
      notes: 'E2E QA — Avtosalon müraciəti.',
      // A real full-size listing photo, not the logo — the document upload treats non-PDF
      // files as mediaType IMAGE (640px minimum), and the 352x352 logo fails that check.
      documentPath: company.listings[0].photos[0],
      firstName: 'Elvin',
      lastName: 'Salon',
      email: `qa-${Date.now()}@avtoline.az.local`,
    });

    const adminContext = await browser.newContext({ baseURL: 'http://localhost:3001' });
    const adminPage = await adminContext.newPage();
    await loginAsAdmin(adminPage);
    await adminApproveBusinessApplication(adminPage, company.companyName);

    await refreshAndSeeApproved(page, 'Salon profilinə keç');
    await submitSalonProfile(page, {
      companyName: company.companyName,
      taxId: '1234567890',
      description: `${company.companyName} — E2E QA salon profili.`,
      logoPath: company.logo,
      coverPaths: [company.cover],
      address: company.address,
      city: company.city,
      phone,
      whatsapp: phone,
      email: `qa-${Date.now()}@avtoline.az.local`,
    });

    await adminApproveSalonReview(adminPage, company.companyName);
    await activateSalon(page);

    // Sifarişlə is a per-listing choice for a live salon; this still grants ORDER_LISTING
    // for the QA listing script that expects the make to be authorized.
    await adminGrantOrderListing(adminPage, company.companyName, orderListing.make);

    await adminContext.close();
  });

  test('Rəsmi diler: application with makes -> admin approval -> salon profile CTA', async ({ page, browser }) => {
    const manifest = loadManifest();
    const company = manifest.importer;
    const phone = testPhone(company.companyName);
    const makes = [...new Set(company.listings.map((l) => l.make))];

    await authenticateAs(page, phone);
    await submitBusinessApplication(page, {
      type: 'SHOWROOM',
      official: true,
      companyName: company.companyName,
      taxId: '0987654321',
      notes: 'E2E QA — rəsmi diler müraciəti.',
      makes,
      // A real full-size listing photo, not the logo — the document upload treats non-PDF
      // files as mediaType IMAGE (640px minimum), and the 352x352 logo fails that check.
      documentPath: company.listings[0].photos[0],
      firstName: 'Aygun',
      lastName: 'Official',
      email: `qa-${Date.now()}@avtoline.az.local`,
    });

    const adminContext = await browser.newContext({ baseURL: 'http://localhost:3001' });
    const adminPage = await adminContext.newPage();
    await loginAsAdmin(adminPage);
    await adminApproveBusinessApplication(adminPage, company.companyName);

    await refreshAndSeeApproved(page, 'Salon profilinə keç');

    await adminContext.close();
  });
});

test.describe('real business application flow — sanity', () => {
  test.skip(!manifestExists(), 'Real-data manifest not found — run `npm run qa:real-business` locally (never available in CI, data is gitignored)');
  test('manifest loads and has real photos on disk', () => {
    const manifest = loadManifest();
    for (const key of ['showroom', 'importer'] as const) {
      const company = manifest[key];
      expect(company.listings.length).toBeGreaterThan(0);
      for (const listing of company.listings) {
        expect(listing.photos.length).toBeGreaterThan(0);
        if (listing.availableByOrder) {
          expect(listing.photos.length).toBeGreaterThanOrEqual(7);
        }
      }
    }
  });
});
