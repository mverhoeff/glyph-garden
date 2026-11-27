import type { SettingsStore } from '../platform/storage';

type Engine = readonly [name: string, url: string];
const GOOGLE: Engine = ['Google', 'https://www.google.com/search?q='];

// The engines in the order the engine chip cycles through them.
export const ENGINES: readonly Engine[] = [
  GOOGLE,
  ['DuckDuckGo', 'https://duckduckgo.com/?q='],
  ['Kagi', 'https://kagi.com/search?q='],
  ['Startpage', 'https://www.startpage.com/do/search?q='],
];

const MAX_HEIGHT = 144; // px: the box grows line by line, up to six lines, then scrolls

// Where a query should go, or null when there is nothing to search for. Whitespace (line breaks too) collapses
// to single spaces. A single token that looks like a domain or URL opens directly, with https:// added when it has
// no scheme; anything else is searched for with the engine.
export function resolveQuery(text: string, engineUrl: string): string | null {
  const q = text.replace(/\s+/g, ' ').trim();
  if (!q) return null;
  const isUrl = !/\s/.test(q) && /^(https?:\/\/)?[\w-]+(\.[\w-]+)+(:\d+)?(\/\S*)?$/i.test(q);
  return isUrl ? (/^https?:\/\//i.test(q) ? q : 'https://' + q) : engineUrl + encodeURIComponent(q);
}

export interface SearchOptions {
  form: HTMLFormElement;
  box: HTMLTextAreaElement;
  engineButton: HTMLElement;
  engineLabel: HTMLElement; // the span inside the engine chip that holds its name
  store: SettingsStore;
  go(url: string): void; // navigate
}

export function createSearch(opts: SearchOptions): void {
  const { form, box, engineButton, engineLabel, store } = opts;
  let engine = Math.min(ENGINES.length - 1, store.get('engine', 0));
  // a stored index that is no longer valid (negative, say) falls back to the first engine
  const engineEntry = (): Engine => ENGINES[engine] ?? GOOGLE;
  const paintEngine = (): void => {
    engineLabel.textContent = ' Search with ' + engineEntry()[0];
  };
  engineButton.addEventListener('click', () => {
    engine = (engine + 1) % ENGINES.length;
    store.set('engine', engine);
    paintEngine();
  });
  paintEngine();

  const fit = (): void => {
    box.style.height = 'auto';
    box.style.height = Math.min(MAX_HEIGHT, box.scrollHeight) + 'px';
    box.style.overflowY = box.scrollHeight > MAX_HEIGHT ? 'auto' : 'hidden';
  };
  box.addEventListener('input', fit);
  // Enter searches, Shift+Enter adds a line
  box.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      form.requestSubmit();
    }
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const url = resolveQuery(box.value, engineEntry()[1]);
    if (url) opts.go(url);
  });
}
