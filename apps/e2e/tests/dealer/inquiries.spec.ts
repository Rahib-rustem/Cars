import { test, expect } from '@playwright/test';
import { open, sessionOf } from './session';

// DQ-011 — docs/flows/dealer-inquiries/CASES.md
test.use({ storageState: sessionOf('manager') });

test('the salon moves an inquiry through its stages, keeps a private note and replies from a template', async ({ page }) => {
  await open(page, '/dashboard/inquiries');
  await expect(page.getByRole('button', { name: /^Danışıqda · 1$/ })).toBeVisible();

  await page.getByRole('button', { name: /Lalə Nəbiyeva/ }).click();
  const bar = page.getByTestId('dealer-inquiry-bar');
  await bar.getByLabel('Mərhələ').selectOption('NEGOTIATING');
  await expect(page.getByRole('button', { name: /^Danışıqda · 2$/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Yeni · 2$/ })).toBeVisible();

  const note = bar.getByPlaceholder('Məs. cümə günü baxmağa gələcək');
  await note.fill('Corolla-nı trade-in kimi gətirəcək, cümə');
  await note.blur();
  await expect(bar.getByRole('status')).toHaveText('Saxlanıldı');

  await page.getByRole('button', { name: 'Şablon' }).click();
  await page.getByRole('menuitem', { name: 'Trade-in' }).click();
  const composer = page.getByPlaceholder('Mesajınızı yazın…');
  await expect(composer).toHaveValue(/Trade-in edirik/);
  await page.getByRole('button', { name: /Göndər/ }).click();
  await expect(page.getByText(/Trade-in edirik\. Avtomobilinizin/).last()).toBeVisible();

  // Reload: stage and note are stored, not just local state.
  await page.reload();
  await page.getByRole('button', { name: /Lalə Nəbiyeva/ }).click();
  await expect(page.getByTestId('dealer-inquiry-bar').getByLabel('Mərhələ')).toHaveValue('NEGOTIATING');
  await expect(page.getByTestId('dealer-inquiry-bar').getByPlaceholder('Məs. cümə günü baxmağa gələcək'))
    .toHaveValue('Corolla-nı trade-in kimi gətirəcək, cümə');
});
