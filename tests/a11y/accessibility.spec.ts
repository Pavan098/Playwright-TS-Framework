import AxeBuilder from '@axe-core/playwright';
import { test, expect } from '../../src/fixtures';
import { ROUTES } from '../../src/data/factories';

/**
 * WCAG 2.1 AA scans with axe-core on each key screen.
 * Violations are attached to the HTML report so they can be triaged.
 */
const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];

async function scan(page: import('@playwright/test').Page, name: string) {
  const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  await test.info().attach(`axe-${name}.json`, {
    body: JSON.stringify(results.violations, null, 2),
    contentType: 'application/json',
  });
  const summary = results.violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.length} node(s)`);
  expect(summary, `WCAG violations on ${name} screen`).toEqual([]);
}

test.describe('Accessibility (WCAG 2.1 AA)', () => {
  test('login screen', { tag: ['@a11y'] }, async ({ loginPage, page }) => {
    await loginPage.open();
    await scan(page, 'login');
  });

  test('search results screen', { tag: ['@a11y'] }, async ({ loggedIn: search, page }) => {
    await search.search(ROUTES.withSeats.from, ROUTES.withSeats.to);
    await expect(search.results.first()).toBeVisible();
    await scan(page, 'search-results');
  });

  test('booking form screen', { tag: ['@a11y'] }, async ({ loggedIn: search, bookingPage, page }) => {
    await search.search(ROUTES.withSeats.from, ROUTES.withSeats.to);
    await search.selectFlight(ROUTES.withSeats.flightId);
    await expect(bookingPage.confirm).toBeVisible();
    await scan(page, 'booking-form');
  });

  test('every form field has an accessible name', { tag: ['@a11y'] }, async ({ loginPage, page }) => {
    await loginPage.open();
    for (const field of await page.locator('input:visible, select:visible').all()) {
      await expect(field).toHaveAccessibleName(/.+/);
    }
  });
});
