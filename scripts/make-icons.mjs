// Renders the PNG manifest icons from public/icons/icon.svg. Chromium rejects SVG manifest icons,
// so both packages ship PNGs. Run by hand when the SVG changes; the PNGs are committed.
import { readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const SIZES = [16, 32, 48, 96, 128];
const dir = resolve(dirname(fileURLToPath(import.meta.url)), '../public/icons');
const svg = await readFile(resolve(dir, 'icon.svg'));

for (const size of SIZES) {
  // Rasterise at a density that yields at least the target size, then downscale, so small
  // sizes stay crisp instead of being upscaled from the 96px viewBox.
  const density = Math.max(72, Math.ceil((72 * size * 4) / 96));
  const out = resolve(dir, `icon-${size}.png`);
  await sharp(svg, { density }).resize(size, size).png({ compressionLevel: 9 }).toFile(out);
  process.stdout.write(`wrote ${out}\n`);
}
