import type { Species } from '../engine/types';

export interface Picker {
  mark(id: string): void; // highlight the selected animal's button and scroll it into view
}

// One button per animal, in picker order, each with its colour dot.
export function createPicker(
  bar: HTMLElement,
  species: readonly Species[],
  onPick: (id: string) => void,
): Picker {
  for (const s of species) {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.id = s.id;
    const dot = document.createElement('span');
    dot.className = 'dot';
    dot.style.background = s.dot;
    b.append(dot, s.label);
    b.addEventListener('click', () => onPick(s.id));
    bar.appendChild(b);
  }
  return {
    mark(id) {
      for (const b of bar.children) {
        if (!(b instanceof HTMLElement)) continue;
        const on = b.dataset.id === id;
        b.classList.toggle('on', on);
        if (on) b.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      }
    },
  };
}

// Keys 1-9 pick the first nine animals and 0 the tenth. Ignored while typing in a field or with a modifier held,
// so shortcuts of the browser and of the search box keep working.
export function bindNumberKeys(species: readonly Species[], onPick: (id: string) => void): void {
  addEventListener('keydown', (e) => {
    if (e.target instanceof Element && e.target.closest('input, select, textarea')) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const i = e.key === '0' ? 9 : parseInt(e.key, 10) - 1;
    const s = species[i];
    if (s) onPick(s.id);
  });
}
