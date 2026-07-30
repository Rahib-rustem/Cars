import { test } from '@playwright/test';
import { authenticateBuyer } from './helpers/auth';
import { fillAndPublishListing } from './helpers/createListingFlow';

test('buyer can create a listing through the full picker flow', async ({ page }) => {
  await authenticateBuyer(page);
  await page.goto('/elanlar/yarat');
  await fillAndPublishListing(page);
});
