import { test, expect } from '@playwright/test';
import { authenticateBuyer } from './helpers/auth';
import { createActiveListing } from './helpers/fixtures';

test('authenticated buyer can send a message to the seller', async ({ page }) => {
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
