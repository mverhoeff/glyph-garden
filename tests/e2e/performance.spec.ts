import { expect, test } from '@playwright/test';
import process from 'node:process';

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

// Average milliseconds of simulation plus drawing per frame. A 60 Hz frame has 16.7 ms in all; CI runners are
// slower and noisier than a desktop, so they get double.
const BUDGET_MS = process.env.CI ? 12 : 6;
const FRAMES = 240;
const WARMUP = 20; // let the JIT settle first, so the average reflects steady running

for (const id of ANIMALS) {
  test(`${id} stays within the frame budget`, async ({ page }, info) => {
    await page.goto('/');
    await page.locator(`#species button[data-id="${id}"]`).click();
    // the cursor on the canvas is the costlier case: every frame then ranks the animals by distance to it
    await page.mouse.move(400, 660);
    await page.waitForTimeout(500);

    const avg = await page.evaluate(
      ({ frames, warmup }) => {
        const gg = window.glyphGarden;
        if (!gg) throw new Error('debug handle missing');
        const { world, renderer, loop } = gg;
        loop.stop();
        const frame = (): void => {
          world.step(1 / 60);
          renderer.render();
        };
        for (let i = 0; i < warmup; i++) frame();
        const t0 = performance.now();
        for (let i = 0; i < frames; i++) frame();
        return (performance.now() - t0) / frames;
      },
      { frames: FRAMES, warmup: WARMUP },
    );

    // the page's own loop must really be stopped, or its frames would have run between ours
    const t = await page.evaluate(() => window.glyphGarden?.world.t);
    await page.mouse.move(500, 700);
    await page.waitForTimeout(200);
    expect(await page.evaluate(() => window.glyphGarden?.world.t)).toBe(t);

    info.annotations.push({ type: 'frame ms', description: avg.toFixed(2) });
    expect(avg, `${id}: ${avg.toFixed(2)} ms per frame`).toBeLessThan(BUDGET_MS);
  });
}
