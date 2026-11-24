import { test, expect } from '@playwright/test';
import { open, sessionOf } from './session';

// MW-001..003 — docs/flows/dealer-inquiries/CASES.md. Phone-width checks from the 2026-11-23
// mobile-web audit: one messages inbox for a salon, notifications panel inside the screen,
// no <p> inside <p> on the account profile.
test.use({ storageState: sessionOf('owner'), viewport: { width: 390, height: 664 }, isMobile: true, hasTouch: true });

test('a salon\'s bottom-bar Mesajlar opens the dashboard inbox', async ({ page }) => {
  await open(page, '/');
  // The header's own nav carries no Mesajlar link on a phone — the last match is the bottom bar.
  const messages = page.getByRole('link', { name: 'Mesajlar', exact: true }).last();
  await expect(messages).toHaveAttribute('href', '/dashboard/inquiries');
  await messages.click();
  await expect(page).toHaveURL(/\/dashboard\/inquiries$/);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
});

test('the notifications panel stays inside a phone screen', async ({ page }) => {
  await open(page, '/');
  await page.getByRole('button', { name: 'Bildirişlər' }).click();
  const panel = page.getByRole('dialog', { name: 'Bildirişlər' });
  await expect(panel).toBeVisible();
  const box = (await panel.boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(390);
  await expect(panel.getByRole('heading', { name: 'Bildirişlər' })).toBeInViewport({ ratio: 1 });
});

test('the account profile renders without nested paragraphs (hydration error)', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await open(page, '/account/profile');
  await expect(page.getByRole('heading', { name: 'Hesabı sil' })).toBeVisible();
  expect(await page.evaluate(() => document.querySelectorAll('p p').length)).toBe(0);
  expect(errors.filter((e) => /cannot be a descendant|cannot contain a nested|hydration/i.test(e))).toEqual([]);
});
