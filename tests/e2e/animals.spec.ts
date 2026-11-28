import { expect, test } from '@playwright/test';

// Picker order.
const ANIMALS = [
  'butterfly',
  'jellyfish',
  'dragonfly',
  'koi',
  'frog',
  'crane',
  'crab',
  'betta',
  'bee',
  'gecko',
  'swift',
  'manta',
  'firefly',
];

for (const id of ANIMALS) {
  test(`${id} survives the cursor and a click`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
    });
    await page.goto('/');
    await page.locator(`#species button[data-id="${id}"]`).click();
    await page.waitForTimeout(1500);

    // sweep below the search box, where nothing but the canvas takes the pointer
    await page.mouse.move(60, 700);
    await page.mouse.move(1380, 620, { steps: 30 });
    await page.mouse.click(300, 680);
    await page.waitForTimeout(1000);

    const state = await page.evaluate(() => {
      const w = window.glyphGarden?.world;
      return { id: w?.sp?.id, poses: (w?.animals ?? []).map((a) => [a.x, a.y, a.h]) };
    });
    expect(state.id).toBe(id);
    expect(state.poses.length).toBeGreaterThan(0);
    for (const pose of state.poses) for (const v of pose) expect(Number.isFinite(v)).toBe(true);
    expect(errors).toEqual([]);
  });
}
