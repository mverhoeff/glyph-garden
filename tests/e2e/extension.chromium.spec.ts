import { chromium, expect, test } from '@playwright/test';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

const EXT = resolve('dist/chromium');

test('a new tab shows the page with the extension loaded', async () => {
  // The web server only builds dist/web; the packaged folder comes from `npm run build:ext`.
  expect(existsSync(resolve(EXT, 'manifest.json')), 'run `npm run build:ext` first').toBe(true);

  // Extensions need a persistent context and the full Chromium build: the headless shell Playwright uses by
  // default cannot load them.
  const context = await chromium.launchPersistentContext('', {
    channel: 'chromium',
    viewport: { width: 1440, height: 810 },
    args: [`--disable-extensions-except=${EXT}`, `--load-extension=${EXT}`],
  });
  try {
    const errors: string[] = [];
    const page = await context.newPage();
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
    });
    await page.goto('chrome://newtab/');

    await expect(page).toHaveURL(/^chrome-extension:\/\/[a-p]{32}\/index\.html$/);
    await expect(page.locator('#species button')).toHaveCount(13);
    await expect(page.locator('#clock')).toHaveText(/^\d\d:\d\d$/);
    await expect
      .poll(() => page.evaluate(() => window.glyphGarden?.world.animals.length ?? 0))
      .toBeGreaterThan(0);
    expect(errors).toEqual([]);
  } finally {
    await context.close();
  }
});
