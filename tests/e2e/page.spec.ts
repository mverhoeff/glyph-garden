import { expect, type Page, test } from '@playwright/test';

// Collects uncaught exceptions and console errors for the whole test.
function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  return errors;
}

test('loads with no errors', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/');
  await expect(page.locator('#species button')).toHaveCount(13);
  // let the loop run for a while, so errors thrown inside frames show up too
  await page.waitForTimeout(1000);
  expect(await page.evaluate(() => window.glyphGarden?.world.animals.length ?? 0)).toBeGreaterThan(0);
  expect(errors).toEqual([]);
});

test('shows the time as hh:mm', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#clock')).toHaveText(/^\d\d:\d\d$/);
});

test('the search box grows with a long query', async ({ page }) => {
  await page.goto('/');
  const box = page.locator('#q');
  const before = (await box.boundingBox())?.height ?? 0;
  await box.fill('a long query that wraps onto several lines '.repeat(6));
  await expect.poll(async () => (await box.boundingBox())?.height ?? 0).toBeGreaterThan(before);
});

test('Shift+Enter adds a line instead of searching', async ({ page }) => {
  await page.goto('/');
  const box = page.locator('#q');
  await box.click();
  await page.keyboard.type('first');
  await page.keyboard.press('Shift+Enter');
  await page.keyboard.type('second');
  await expect(box).toHaveValue('first\nsecond');
  // still on the page: Enter alone would have navigated to the search engine
  await expect(page).toHaveURL('/');
});
