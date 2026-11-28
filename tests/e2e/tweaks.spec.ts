import { expect, type Page, test } from '@playwright/test';

const density = (page: Page) => page.getByRole('slider', { name: 'Density' });

async function openPanel(page: Page): Promise<void> {
  await page.locator('#tweaksBtn').click();
  await expect(page.locator('#tweaks')).toBeVisible();
}

test('a changed tweak survives a reload', async ({ page }) => {
  await page.goto('/');
  await openPanel(page);
  await density(page).fill('2');
  expect(await page.evaluate(() => window.glyphGarden?.world.T.density)).toBe(2);

  await page.reload();
  await openPanel(page);
  await expect(density(page)).toHaveValue('2');
  expect(await page.evaluate(() => window.glyphGarden?.world.T.density)).toBe(2);
});

test('Reset restores the defaults', async ({ page }) => {
  await page.goto('/');
  await openPanel(page);
  const initial = await density(page).inputValue();
  await density(page).fill('2.5');
  await expect(density(page)).toHaveValue('2.5');

  await page.getByRole('button', { name: 'Reset' }).click();
  await expect(density(page)).toHaveValue(initial);
  await page.reload();
  await openPanel(page);
  await expect(density(page)).toHaveValue(initial);
});

// Moves the cursor across the open canvas and reports whether the world ever counted it as present.
async function cursorNoticed(page: Page): Promise<boolean> {
  let seen = false;
  for (let i = 0; i <= 20; i++) {
    await page.mouse.move(80 + i * 60, 680);
    await page.waitForTimeout(40);
    seen ||= (await page.evaluate(() => window.glyphGarden?.world.mouse.on)) === true;
  }
  return seen;
}

test('"React to cursor" off keeps the cursor unnoticed', async ({ page }) => {
  await page.goto('/');
  // with the default on, the same sweep is noticed, so the check below can fail
  expect(await cursorNoticed(page)).toBe(true);

  await openPanel(page);
  const toggle = page.getByRole('checkbox', { name: 'React to cursor' });
  await page.getByText('React to cursor', { exact: true }).click();
  await expect(toggle).not.toBeChecked();
  await page.locator('#tweaksBtn').click();
  await expect(page.locator('#tweaks')).toBeHidden();

  expect(await cursorNoticed(page)).toBe(false);
});
