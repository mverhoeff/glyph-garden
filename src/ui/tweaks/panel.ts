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

  function build(sp: Species, T: Tweaks, defs: Tweaks): void {
    const frag = document.createDocumentFragment();
    const head = el('div', 'phead');
    head.append(
      el('span', 'ptitle', 'Tweaks'),
      headButton('✕', 'Close', () => button.click()),
    );
    frag.append(head);
    for (const [title, items] of groupsFor(sp)) {
      frag.append(el('div', 'section', title));
      for (const it of items) frag.append(itemRow(sp, T, defs, it));
    }
    panel.replaceChildren(frag);
  }

  button.addEventListener('click', () => {
    panel.hidden = !panel.hidden;
    tipBox.hidden = true;
    button.setAttribute('aria-expanded', String(!panel.hidden));
  });

  return { show: build };
}
