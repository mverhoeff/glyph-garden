// Packages the web build as browser extensions. Run after `vite build` (see `npm run build:ext`):
// copies dist/web to dist/<target>, writes the merged manifest, and zips each folder to
// dist/glyph-garden-<target>-<version>.zip. The version comes from package.json so it is set in one place.
import { cp, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import webExt from 'web-ext';

const TARGETS = ['firefox', 'chromium'];
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = resolve(root, 'dist');
const web = resolve(dist, 'web');

const readJson = async (path) => JSON.parse(await readFile(path, 'utf8'));
const isObject = (v) => typeof v === 'object' && v !== null && !Array.isArray(v);

// Objects merge key by key so a target can add to a nested block; arrays and scalars are replaced.
function merge(base, extra) {
  const out = { ...base };
  for (const [key, value] of Object.entries(extra)) {
    out[key] = isObject(value) && isObject(out[key]) ? merge(out[key], value) : value;
  }
  return out;
}

const { version } = await readJson(resolve(root, 'package.json'));
const base = await readJson(resolve(root, 'manifests/base.json'));

try {
  await readFile(resolve(web, 'index.html'));
} catch {
  process.stderr.write('build-extensions: dist/web is missing; run `npm run build` first\n');
  process.exit(1);
}

for (const target of TARGETS) {
  const out = resolve(dist, target);
  await rm(out, { recursive: true, force: true });
  await cp(web, out, { recursive: true });

  const { manifest_version, name, ...rest } = merge(
    base,
    await readJson(resolve(root, `manifests/${target}.json`)),
  );
  // Keep the identifying keys first so the written manifest reads like a hand-written one.
  const manifest = { manifest_version, name, version, ...rest };
  await writeFile(resolve(out, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);

  // web-ext's packager is a plain zip of the folder, which suits Chromium as well as Firefox.
  await webExt.cmd.build(
    {
      sourceDir: out,
      artifactsDir: dist,
      filename: `glyph-garden-${target}-${version}.zip`,
      overwriteDest: true,
    },
    { showReadyMessage: false },
  );
  process.stdout.write(`packaged ${target} ${version}\n`);
}
