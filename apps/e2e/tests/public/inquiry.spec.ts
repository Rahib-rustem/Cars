import { test, expect } from '@playwright/test';
import { authenticateBuyer } from './helpers/auth';
import { createActiveListing } from './helpers/fixtures';

test('authenticated buyer can send a message to the seller', async ({ page }) => {
  // On-platform messaging was replaced by WhatsApp/Call on listing detail (commit 8930f7c9) —
  // ContactSellerSection no longer renders a "Mesaj" button, so this test's first click fails.
  // The chat UI/backend is intentionally kept, not deleted (planned reactivation for Avtosalon
  // dealers on web+app — see docs/FULLSTACK_AUDIT_2026-09-18.md §2), so re-enable this test
  // once that ships instead of "fixing" it against the current, deliberately hidden UI.
  test.skip(true, 'on-platform chat UI is hidden pending Avtosalon messaging reactivation');

  const listing = await createActiveListing(page);
  await authenticateBuyer(page);

  await page.goto(`/elanlar/${listing.slug}`);

  await page.getByRole('button', { name: 'Mesaj', exact: true }).click();

  const composer = page.getByRole('textbox', { name: 'Mesaj' });
  await expect(composer).toBeVisible();
  await composer.fill('Salam, bu maşın hələ satılırmı?');
  await page.getByRole('button', { name: 'Göndər' }).click();

  await expect(page.getByText('Salam, bu maşın hələ satılırmı?')).toBeVisible();
});
