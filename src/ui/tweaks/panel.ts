import type { Species, Tweaks } from '../../engine/types';
import type { SettingsStore } from '../../platform/storage';
import { groupsFor, type TweakItem } from './schema';

// The parts of the world a tweak change has to tell about.
interface TweakTarget {
  recolor(): void;
  sync(): void;
}

export interface TweaksPanelOptions {
  panel: HTMLElement;
  tip: HTMLElement;
  button: HTMLElement; // the Tweaks chip that opens and closes the panel
  store: SettingsStore;
  world: TweakTarget;
  page: PageSettings; // read and updated in place; the panel also stores each change
  onPage: PageHooks;
}

// Settings for the whole page rather than one animal.
export interface PageSettings {
  cell: number;
  grid: boolean;
  daily: boolean;
  saver: boolean;
}

// What to do after a page setting changed and was stored.
export interface PageHooks {
  cell(): void;
  grid(): void;
  daily(on: boolean): void;
  saver(): void;
  name(): void;
}

export interface TweaksPanel {
  // Rebuild the panel for an animal. `T` is the live tweaks object the world reads, so edits apply at once.
  show(sp: Species, T: Tweaks, defs: Tweaks): void;
}

interface SliderSpec {
  label: string;
  min: number;
  max: number;
  step: number;
  int?: boolean;
  tip: string;
  reset(): number;
}

interface ToggleSpec {
  label: string;
  tip: string;
}

function el(tag: string, cls?: string | null, text?: string): HTMLElement {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

function input(type: string): HTMLInputElement {
  const i = document.createElement('input');
  i.type = type;
  return i;
}

const fmt = (it: SliderSpec, v: number): string => (it.int ? String(Math.round(v)) : Number(v).toFixed(2));

export function createTweaksPanel(opts: TweaksPanelOptions): TweaksPanel {
  const { panel, tip: tipBox, button, store, world } = opts;

  function showTip(row: HTMLElement, text: string): void {
    tipBox.replaceChildren(el('div', null, text), el('div', 'dim', 'Double-click the name to reset it.'));
    tipBox.hidden = false;
    const r = row.getBoundingClientRect(),
      p = panel.getBoundingClientRect();
    tipBox.style.top = Math.max(8, Math.min(innerHeight - 70, r.top - 4)) + 'px';
    tipBox.style.right = innerWidth - p.left + 8 + 'px';
  }

  function withTip(row: HTMLElement, text: string): void {
    row.addEventListener('mouseenter', () => showTip(row, text));
    row.addEventListener('mouseleave', () => {
      tipBox.hidden = true;
    });
  }

  function sliderRow(it: SliderSpec, get: () => number, set: (v: number) => void): HTMLElement {
    const row = el('div', 'row');
    const head = el('div', 'head'),
      name = el('span', 'name', it.label),
      val = el('span', 'val');
    head.append(name, val);
    const range = input('range');
    range.min = String(it.min);
    range.max = String(it.max);
    range.step = String(it.step);
    range.setAttribute('aria-label', it.label);
    const paint = (): void => {
      const v = get();
      range.value = String(v);
      val.textContent = fmt(it, v);
      // the filled part of the track
      range.style.setProperty('--p', ((v - it.min) / (it.max - it.min)) * 100 + '%');
    };
    range.addEventListener('input', () => {
      set(+range.value);
      paint();
    });
    name.addEventListener('dblclick', () => {
      set(it.reset());
      paint();
    });
    withTip(row, it.tip);
    row.append(head, range);
    paint();
    return row;
  }

  function toggleRow(it: ToggleSpec, get: () => boolean, set: (v: boolean) => void): HTMLElement {
    const row = el('label', 'row toggle');
    const name = el('span', 'name', it.label);
    const box = input('checkbox');
    box.checked = get();
    const sw = el('span', 'switch');
    box.addEventListener('change', () => set(box.checked));
    withTip(row, it.tip);
    row.append(name, box, sw);
    return row;
  }

  function headButton(text: string, title: string, fn: () => void): HTMLButtonElement {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = text;
    b.title = title;
    b.addEventListener('click', fn);
    return b;
  }

  // Only the values that differ from the animal's defaults are stored.
  function saveTweaks(sp: Species, T: Tweaks, defs: Tweaks): void {
    const diff: Partial<Record<keyof Tweaks, unknown>> = {};
    for (const k of Object.keys(T) as (keyof Tweaks)[]) if (T[k] !== defs[k]) diff[k] = T[k];
    store.set('tw:' + sp.id, diff);
  }

  function applied(k: keyof Tweaks): void {
    if (k === 'hue') world.recolor();
    else if (['density', 'size', 'farDepth', 'farBias'].includes(k)) world.sync();
  }

  function itemRow(sp: Species, T: Tweaks, defs: Tweaks, it: TweakItem): HTMLElement {
    const changed = (): void => {
      saveTweaks(sp, T, defs);
      applied(it.k);
    };
    if (it.bool)
      return toggleRow(
        it,
        () => T[it.k],
        (v) => {
          T[it.k] = v;
          changed();
        },
      );
    // foodRange is optional in the type but present for every animal whose groups list it
    const get = (): number => T[it.k] as number;
    return sliderRow({ ...it, reset: () => defs[it.k] as number }, get, (v) => {
      T[it.k] = v;
      changed();
    });
  }

  function resetTweaks(sp: Species, T: Tweaks, defs: Tweaks): void {
    // T is the object the world holds, so it is emptied and refilled rather than replaced
    for (const k of Object.keys(T)) Reflect.deleteProperty(T, k);
    Object.assign(T, defs);
    saveTweaks(sp, T, defs);
    world.recolor();
    world.sync();
    build(sp, T, defs);
  }

  function copyButton(sp: Species, T: Tweaks): HTMLButtonElement {
    const copy = headButton('Copy', `Copy the ${sp.label.toLowerCase()} settings as text`, () => {
      const text = JSON.stringify({ animal: sp.id, tweaks: T }, null, 2),
        done = (ok: boolean): void => {
          copy.textContent = ok ? 'Copied' : 'Failed';
          setTimeout(() => {
            copy.textContent = 'Copy';
          }, 1200);
        };
      // the clipboard API can be missing (insecure context) or throw, as well as reject
      try {
        navigator.clipboard.writeText(text).then(
          () => done(true),
          () => done(false),
        );
      } catch {
        done(false);
      }
    });
    return copy;
  }

  function pageRows(): HTMLElement[] {
    const { page, onPage } = opts;
    const nameRow = el('label', 'row field');
    nameRow.append(el('span', 'name', 'Your name'));
    const nameIn = input('text');
    nameIn.maxLength = 30;
    nameIn.placeholder = 'optional';
    nameIn.value = store.get('name', '');
    nameIn.addEventListener('input', () => {
      store.set('name', nameIn.value);
      onPage.name();
    });
    nameRow.append(nameIn);
    return [
      el('div', 'section', 'Page'),
      sliderRow(
        {
          label: 'Cell size',
          min: 6,
          max: 18,
          step: 1,
          int: true,
          tip: 'The size of one grid square, in pixels.',
          reset: () => 10,
        },
        () => page.cell,
        (v) => {
          page.cell = v;
          store.set('cell', v);
          onPage.cell();
        },
      ),
      toggleRow(
        { label: 'Show grid', tip: 'Draw the faint grid lines behind everything.' },
        () => page.grid,
        (v) => {
          page.grid = v;
          store.set('grid', v);
          onPage.grid();
        },
      ),
      toggleRow(
        {
          label: 'Animal of the day',
          tip: 'Opens with a different animal each day. If you pick one yourself, it stays until midnight.',
        },
        () => page.daily,
        (v) => {
          page.daily = v;
          store.set('daily', v);
          store.set('manual', null);
          onPage.daily(v);
        },
      ),
      toggleRow(
        {
          label: 'Battery saver',
          tip: 'Draws 30 times a second instead of 60, and pauses after a minute without input.',
        },
        () => page.saver,
        (v) => {
          page.saver = v;
          store.set('saver', v);
          onPage.saver();
        },
      ),
      nameRow,
    ];
  }

  function build(sp: Species, T: Tweaks, defs: Tweaks): void {
    const frag = document.createDocumentFragment();
    const head = el('div', 'phead');
    head.append(
      el('span', 'ptitle', 'Tweaks'),
      copyButton(sp, T),
      headButton('Reset', `Reset the ${sp.label.toLowerCase()} settings`, () => resetTweaks(sp, T, defs)),
      headButton('✕', 'Close', () => button.click()),
    );
    frag.append(head);
    for (const [title, items] of groupsFor(sp)) {
      frag.append(el('div', 'section', title));
      for (const it of items) frag.append(itemRow(sp, T, defs, it));
    }
    frag.append(...pageRows());
    panel.replaceChildren(frag);
  }

  button.addEventListener('click', () => {
    panel.hidden = !panel.hidden;
    tipBox.hidden = true;
    button.setAttribute('aria-expanded', String(!panel.hidden));
  });

  return { show: build };
}
