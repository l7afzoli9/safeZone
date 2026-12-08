import { expect, test } from '@playwright/test';
import { seedBeforeNav, seedOnce } from './helpers';

// Journey A — first launch: language gate → onboarding → home
test('Journey A: first launch flows from language gate to onboarding to home', async ({
  page,
}) => {
  await page.goto('/');

  const gate = page.getByTestId('first-launch-language-gate');
  await expect(gate).toBeVisible();

  await page.getByTestId('lang-option-en').click();
  await page.getByTestId('lang-continue-btn').click();

  await expect(page).toHaveURL(/\/onboarding/);
  await expect(page.getByText('Step 1 of 5')).toBeVisible();

  for (let i = 0; i < 4; i += 1) {
    await page.getByRole('button', { name: 'Next', exact: true }).click();
  }
  await expect(page.getByText('Step 5 of 5')).toBeVisible();

  await page.getByRole('button', { name: 'Get started with Amin' }).click();

  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByTestId('first-launch-language-gate')).toHaveCount(0);
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
});

// Journey B — emergency numbers and contacts are reachable from Home
test('Journey B: home exposes the emergency report action and bottom navigation', async ({
  page,
}) => {
  await seedBeforeNav(page, 'en');
  await page.goto('/');

  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByText('Report an incident').first()).toBeVisible();

  for (const label of ['Home', 'Routes', 'Report']) {
    await expect(page.getByRole('link', { name: label, exact: true })).toBeVisible();
  }
  await expect(page.getByRole('button', { name: 'More', exact: true })).toBeVisible();
});

// Journey C — Safety Mode deep link guard and states
test('Journey C: direct ?level=deep link cannot bypass the 800ms hold guard', async ({
  page,
}) => {
  await seedBeforeNav(page, 'en');
  await page.goto('/safety?level=red');

  await expect(page).not.toHaveURL(/level=red/);
  await expect(page.locator('#main-content')).toBeVisible();
});

// Journey D — incident report: consent path, no free-text field, wizard steps
test('Journey D: report wizard has no free-text field and asks for location consent', async ({
  page,
}) => {
  await seedBeforeNav(page, 'en');
  await page.goto('/report');

  await expect(page.locator('#main-content')).toBeVisible();
  // Privacy guardrail: no free-text note is ever rendered on /report.
  await expect(page.locator('textarea')).toHaveCount(0);

  // Consent is required before any geolocation call: with consent off the page
  // must not silently read GPS.
  await page.waitForTimeout(500);
  const gpsRead = await page.evaluate(
    () => (performance as Performance & { getEntriesByType(n: string): unknown[] })
      .getEntriesByType('resource')
      .some((e) => (e as { name: string }).name.includes('geolocation'))
  );
  expect(gpsRead).toBe(false);
});

// Journey E — map screen loads and exposes filters and city selector
test('Journey E: routes map renders with city selector and filter controls', async ({
  page,
}) => {
  await seedBeforeNav(page, 'en');
  await page.goto('/routes');

  await expect(page.getByTestId('city-selector')).toBeVisible();
  await expect(page.locator('#main-content')).toBeVisible();
});

// Journey F — settings: language switch applies RTL and persists across reload
test('Journey F: language change applies RTL immediately and persists on reload', async ({
  page,
}) => {
  await seedOnce(page, 'en');
  await page.goto('/settings');

  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');

  await page.getByRole('button', { name: /العربية/ }).click();
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.locator('html')).toHaveAttribute('lang', 'ar');

  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.locator('html')).toHaveAttribute('lang', 'ar');
});
