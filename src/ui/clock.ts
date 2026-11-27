import { greetingFor } from './greetings';

export interface ClockOptions {
  clock: HTMLElement;
  date: HTMLElement;
  greet: HTMLElement;
  name(): string; // read on every tick, so a changed name shows at once
}

export interface Clock {
  tick(): void; // repaint now
}

// Writing only changed text keeps the once-a-second tick from touching the DOM most of the time.
function setText(el: HTMLElement, t: string): void {
  if (el.textContent !== t) el.textContent = t;
}

// The time (24-hour HH:MM), the date ("Friday, 27 November") and the greeting, refreshed every second.
export function createClock(opts: ClockOptions): Clock {
  const variant = Math.floor(Math.random() * 5); // one line per tab, per time of day
  function tick(): void {
    const now = new Date(),
      h = now.getHours();
    setText(opts.greet, greetingFor(h, variant, opts.name()));
    setText(opts.clock, String(h).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0'));
    setText(
      opts.date,
      now.toLocaleDateString('en-GB', { weekday: 'long' }) +
        ', ' +
        now.getDate() +
        ' ' +
        now.toLocaleDateString('en-GB', { month: 'long' }),
    );
  }
  tick();
  setInterval(tick, 1000);
  return { tick };
}
