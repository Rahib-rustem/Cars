import { expect, test } from '@playwright/test';
import { signInAdmin } from '../support/admin';

/**
 * Admin panel "Yeni elan" — LISTING-ADM-001, docs/flows/create-listing/CASES.md.
 * Owner rule (2026-11-25): an admin creates a listing exactly as a user does — the same catalog
 * cascade, media upload and validators, not a second form. Since the shared @cars/listing-form
 * (2026-11-27) the panel's /cars/new is that form; the old free-text CarFormModal is gone.
 */
test('LISTING-ADM-001 — "Yeni elan" opens the same create flow a user gets (catalog make search, not free text)', async ({ page }) => {
  await signInAdmin(page);
  await page.goto('/cars');
  await page.getByRole('button', { name: 'Yeni elan' }).click();
  await expect(page.getByPlaceholder('Marka axtar...')).toBeVisible({ timeout: 10_000 });
});

/**
 * LISTING-ADM-017 — an admin's listing has no volume limit (createCarAsAdmin skips the abuse guard),
 * so the info note must not tell the admin "saatda 5, gündə 10" — the site's sellers still see it
 * (LISTING-UI-006).
 */
test('LISTING-ADM-017 — the info note shows no seller limits to an admin', async ({ page }) => {
  await signInAdmin(page);
  await page.goto('/cars/new');
  await page.getByRole('button', { name: 'Elan yerləşdirmə haqqında' }).click();
  const note = page.getByRole('note', { name: 'Elan yerləşdirmə haqqında' });
  await expect(note).toBeVisible();
  await expect(note.getByText(/Limitlər/)).toHaveCount(0);
});

/**
 * LISTING-ADM-016 — the shared form inside the admin shell (FLOW §9 #15). The panel scrolls its
 * `<main>`, not the page: the photo step's hidden file inputs used to escape to the page root and
 * make the page 2600 px tall, then the form's auto-scroll moved the whole shell — sidebar and top
 * bar off screen, the bottom cut. Walks the real catalog cascade to the photo step at a laptop,
 * a small laptop and a phone and checks the shell after every auto-scroll.
 */
for (const [name, width, height] of [['1366×768', 1366, 768], ['1024×768', 1024, 768], ['390×844', 390, 844]] as const) {
  test(`LISTING-ADM-016 — ${name}: the sidebar and top bar stay put while the form scrolls itself`, async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width, height });
    await signInAdmin(page);
    await page.goto('/cars/new');
    const shell = () => page.evaluate(() => {
      const main = document.querySelector('main')!;
      const bar = document.querySelector('[data-listing-progress]');
      // a stuck bar must sit flush with <main>'s top; one still in its place in the flow is not measured
      const stuckGap = (el: HTMLElement, box: HTMLElement) => {
        const top = el.getBoundingClientRect().top;
        el.style.position = 'static';
        const flowTop = el.getBoundingClientRect().top;
        el.style.position = '';
        return top - flowTop > 1 ? Math.round(top - box.getBoundingClientRect().top) : 0;
      };
      const aside = [...document.querySelectorAll('aside')].find((a) => a.getBoundingClientRect().width > 0);
      return {
        pageScroll: document.scrollingElement!.scrollTop,
        pageTaller: document.scrollingElement!.scrollHeight - innerHeight,
        headerTop: document.querySelector('header')!.getBoundingClientRect().top,
        sidebarTop: aside ? aside.getBoundingClientRect().top : 0,
        mainScroll: main.scrollTop,
        barGap: bar ? stuckGap(bar as HTMLElement, main) : 0,
      };
    });
    const expectShellInPlace = async (step: string) => {
      await page.waitForTimeout(900); // the form's own scroll: ≥ 400 ms delay + smooth
      const s = await shell();
      expect(s, step).toMatchObject({ pageScroll: 0, headerTop: 0, sidebarTop: 0, barGap: 0 });
      expect(s.pageTaller, `${step}: the page grew past the screen`).toBeLessThanOrEqual(1);
    };

    await page.getByPlaceholder('Marka axtar...').fill('Hyundai');
    await page.getByRole('button', { name: 'Hyundai', exact: true }).click({ timeout: 30_000 });
    await page.locator('#listing-section-model').getByPlaceholder('Model axtar...').fill('Palisade');
    await page.locator('#listing-section-model').getByRole('button', { name: 'Palisade', exact: true }).click({ timeout: 30_000 });
    await expectShellInPlace('after model');
    await page.locator('#listing-section-year').getByRole('button', { name: '2025', exact: true }).click({ timeout: 15_000 });
    await expectShellInPlace('after year');
    for (const id of ['generation', 'fuelType', 'drivetrain', 'transmission', 'modification']) {
      const options = page.locator(`#listing-section-${id} [aria-pressed="false"]`);
      if (!(await options.count())) continue;
      await options.first().click({ timeout: 15_000 });
      await expectShellInPlace(`after ${id}`);
    }
    await expect(page.locator('#listing-section-photos')).toBeVisible({ timeout: 15_000 });
    await expectShellInPlace('photo step open');

    // publishing the unfinished form scrolls to the first error — inside <main>, still not the page
    await page.getByRole('button', { name: /Elan yayımla$/ }).locator('visible=true').first().click();
    await expectShellInPlace('after publish click');
    expect((await shell()).mainScroll, 'the form scrolled its own container').toBeGreaterThan(0);
  });
}
