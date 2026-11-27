import { expect, test, type Page } from '@playwright/test';
import { CAMRY, NOTIFICATIONS, RULE_BREAKING_DESCRIPTIONS } from '../../../fixtures/real-listings/listings';
import { authenticateAs } from '../../helpers/realBusinessFlow';
import { getMyLatestListing } from '../../helpers/createListingFlow';
import {
  anonymous,
  expectNotification,
  fillContact,
  fillDescription,
  fillPriceMileageCity,
  fillVehicle,
  localPhone,
  publishAndConfirm,
  uploadRealPhotos,
} from './realFlow';

/**
 * REAL-RUL-* — the server's posting rules refuse a listing on their own, AI or not
 * (ListingModerationService step 1, ListingRuleChecker). The seller learns why, in the bell and in
 * the cabinet; nobody else can see the listing.
 */

test.describe.configure({ mode: 'serial' });
test.setTimeout(300_000);

async function publishWithDescription(page: Page, n: number, description: string): Promise<{ id: number; slug: string }> {
  await authenticateAs(page, `+994${localPhone(n).slice(1)}`);
  await page.goto('/elanlar/yarat');
  await fillVehicle(page, CAMRY);
  await uploadRealPhotos(page, CAMRY.photos.slice(0, 3));
  await fillPriceMileageCity(page, CAMRY);
  await fillDescription(page, description);
  await fillContact(page, 'Rauf Məmmədov');
  await publishAndConfirm(page);
  const { id, slug } = await getMyLatestListing(page);
  return { id, slug };
}

async function expectRejectedFor(page: Page, listing: { id: number; slug: string }, reason: string) {
  await expect.poll(async () => (await getMyLatestListing(page)).status, { timeout: 60_000 }).toBe('REJECTED');

  // the bell says it, with the reason
  await expectNotification(page, NOTIFICATIONS.rejected, reason);

  // the cabinet shows it as rejected, with the reason under it
  await page.goto('/account');
  const row = page.getByRole('listitem').filter({ has: page.locator(`a[href^="/elanlar/${listing.id}-"]`) });
  // the stand's Next dev server can take a while to render /account under load
  await expect(row).toContainText('İmtina edilib', { timeout: 30_000 });
  await expect(row).toContainText(reason);

  // nobody else sees it
  const anon = await anonymous();
  expect((await anon.get(`/api/cars/${listing.id}`)).status()).toBe(404);
  expect((await anon.get(`/elanlar/${listing.slug}`)).status()).toBe(404);
  await anon.dispose();
}

test('REAL-RUL-001 — a mobile number in the description: refused at once with the contact reason', async ({ page }) => {
  const rule = RULE_BREAKING_DESCRIPTIONS.phone;
  const listing = await publishWithDescription(page, 301, rule.text);
  await expectRejectedFor(page, listing, rule.reason);
});

test('REAL-RUL-002 — a social-network link in the description: refused with the contact reason', async ({ page }) => {
  const rule = RULE_BREAKING_DESCRIPTIONS.link;
  const listing = await publishWithDescription(page, 302, rule.text);
  await expectRejectedFor(page, listing, rule.reason);
});

test('REAL-RUL-003 — "ilkin ödəniş" in the description (the price is only a deposit): refused with the full-price reason', async ({ page }) => {
  const rule = RULE_BREAKING_DESCRIPTIONS.deposit;
  const listing = await publishWithDescription(page, 303, rule.text);
  await expectRejectedFor(page, listing, rule.reason);
});
