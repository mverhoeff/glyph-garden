// Renders the PNG manifest icons from the pixel-art SVGs in public/icons. Chromium rejects SVG manifest icons,
// so both packages ship PNGs. Run by hand when an SVG changes; the PNGs are committed.
// icon.svg is drawn on a 32-pixel grid and icon-16.svg on a 16-pixel grid: shrinking the 32-grid drawing to
// 16 px turns it to mush, so the smallest size has its own drawing.
import { readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const SIZES = [16, 32, 48, 96, 128];
const dir = resolve(dirname(fileURLToPath(import.meta.url)), '../public/icons');

for (const size of SIZES) {
  const svg = await readFile(resolve(dir, size === 16 ? 'icon-16.svg' : 'icon.svg'));
  const grid = Number(/viewBox="0 0 (\d+)/.exec(svg.toString())?.[1]);
  if (!grid) throw new Error('icon SVG has no square viewBox');
  // Rasterise straight at the target size, so each grid pixel lands on whole device pixels wherever the size
  // is a multiple of the grid, instead of being smoothed by a second resize.
  const out = resolve(dir, `icon-${size}.png`);
  await sharp(svg, { density: (72 * size) / grid })
    .resize(size, size)
    .png({ compressionLevel: 9 })
    .toFile(out);
  process.stdout.write(`wrote ${out}\n`);
}
