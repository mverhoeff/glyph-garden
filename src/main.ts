import { registerAnimals } from './animals';
import { Renderer } from './engine/renderer';
import { getSpecies } from './engine/registry';
import type { Species, Tweaks } from './engine/types';
import { World } from './engine/world';
import { localStore } from './platform/storage';
import { createClock } from './ui/clock';
import { createHint } from './ui/hint';
import { createLoop } from './ui/loop';
import { bindNumberKeys, createPicker } from './ui/picker';
import { createSearch } from './ui/search';
import { createTweaksPanel } from './ui/tweaks/panel';
import { defaultsFor } from './ui/tweaks/schema';

declare global {
  interface Window {
    // The one global: a handle for the browser console and the browser tests.
    glyphGarden?: { world: World };
  }
}

function byId<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`#${id} is missing from the page`);
  return el as T;
}

const store = localStore();
const page = {
  cell: store.get('cell', 10),
  grid: store.get('grid', true),
  saver: store.get('saver', false),
  daily: store.get('daily', false),
};

const species = registerAnimals();
const world = new World();
const fx = byId<HTMLCanvasElement>('fx');
const renderer = new Renderer(world, fx, byId<HTMLCanvasElement>('grid'), page.grid);
const fitView = (): void => renderer.resize(innerWidth, innerHeight, page.cell);
fitView();
addEventListener('resize', fitView);

const firstOrNone = species[0];
if (!firstOrNone) throw new Error('no animals are registered');
// a typed copy, so select() below (a hoisted function) keeps the narrowing
const first: Species = firstOrNone;

// ---------- clock, date and greeting ----------
const clock = createClock({
  clock: byId('clock'),
  date: byId('date'),
  greet: byId('greet'),
  // a stored null (cleared by hand) counts as no name
  name: () => store.get<string | null>('name', '') ?? '',
});

// ---------- search ----------
const engineButton = byId('engine');
const engineLabel = engineButton.querySelector('span');
if (!engineLabel) throw new Error('#engine has no label span');
createSearch({
  form: byId<HTMLFormElement>('search'),
  box: byId<HTMLTextAreaElement>('q'),
  engineButton,
  engineLabel,
  store,
  go: (url) => {
    location.href = url;
  },
});

// ---------- picker and tweaks ----------
const panel = createTweaksPanel({
  panel: byId('tweaks'),
  tip: byId('tip'),
  button: byId('tweaksBtn'),
  store,
  world,
  page,
  onPage: {
    cell: fitView,
    grid() {
      renderer.showGrid = page.grid;
      renderer.drawGrid();
    },
    daily() {}, // the animal of the day arrives in a later change
    saver: () => loop.wake(),
    name: () => clock.tick(),
  },
});
const hint = createHint(byId('hint'));
const picker = createPicker(byId('species'), species, select);
bindNumberKeys(species, select);

function select(id: string): void {
  const sp = getSpecies(id) ?? first;
  store.set('species', sp.id);
  // tweaks are stored as the difference from the defaults
  const defs = defaultsFor(sp);
  const tweaks: Tweaks = Object.assign({}, defs, store.get<Partial<Tweaks>>(`tw:${sp.id}`, {}));
  world.use(sp, tweaks);
  picker.mark(sp.id);
  hint.species(sp);
  panel.show(sp, tweaks, defs);
}
select(store.get('species', first.id));

// ---------- pointer ----------
fx.addEventListener('pointerdown', (e) => world.click(e.clientX / world.cs, e.clientY / world.cs));
let moveAt = 0;
addEventListener('pointermove', (e) => {
  const m = world.mouse,
    x = e.clientX / world.cs,
    y = e.clientY / world.cs,
    now = performance.now();
  // cursor speed in cells per second, for species that startle at a fast cursor
  if (m.inside && now > moveAt)
    m.v = Math.max(m.v, Math.min(120, Math.hypot(x - m.x, y - m.y) / ((now - moveAt) / 1000)));
  m.x = x;
  m.y = y;
  m.inside = true;
  m.idle = 0;
  moveAt = now;
});
document.documentElement.addEventListener('pointerleave', () => {
  world.mouse.inside = false;
});

// ---------- loop ----------
const loop = createLoop({
  frame(dt) {
    world.step(dt);
    renderer.render();
  },
  saver: () => page.saver,
  onPause: (paused) => hint.paused(paused),
});
loop.start();

window.glyphGarden = { world };
