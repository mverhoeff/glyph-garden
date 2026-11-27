import type { Species } from '../engine/types';

const PAUSED = 'paused to save battery · move the mouse to wake';
const FALLBACK = 'click to scatter';

export interface Hint {
  species(sp: Species): void;
  paused(paused: boolean): void;
}

// The line at the bottom: what the current animal does, or why the battery saver stopped drawing.
export function createHint(el: HTMLElement): Hint {
  let sp: Species | null = null,
    isPaused = false;
  const paint = (): void => {
    el.textContent = isPaused ? PAUSED : sp?.hint || FALLBACK;
  };
  return {
    species(s) {
      sp = s;
      paint();
    },
    paused(p) {
      isPaused = p;
      paint();
    },
  };
}
