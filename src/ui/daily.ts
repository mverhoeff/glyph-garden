// The animal of the day: the same animal all day, chosen from the local date alone, never yesterday's animal.

// A pick made by hand while the animal of the day is on; it wins until midnight.
export interface ManualPick {
  day: string;
  id: string;
}

// How far back the daily sequence is replayed (see dailyPick).
const LOOKBACK_DAYS = 30;

// A local calendar day, without zero padding: "2026-1-5".
export function dayKey(d: Date): string {
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

// FNV-1a over the characters of a string, reduced to an index below n.
export function hashIndex(key: string, n: number): number {
  let h = 2166136261;
  for (const ch of key) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return (h >>> 0) % n;
}

// Noon on the calendar day `offset` days from `d`. Stepping by calendar day rather than by 24 hours keeps
// "yesterday" right on the days the clocks change.
function dayFrom(d: Date, offset: number): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + offset, 12);
}

// Each day hashes its date to an animal and moves on by one if that is the animal the day before got. The day
// before's animal depends on its own day before, so the sequence is replayed from LOOKBACK_DAYS back. A chain of
// clashes that long is practically impossible, so every day agrees with the next about which animal it had.
// (The prototype compared with the day before's hash rather than its animal, and found "yesterday" by
// subtracting 24 hours; that repeated an animal now and then and could switch animals mid-day.)
export function dailyPick(now: Date, ids: readonly string[]): string {
  const n = ids.length;
  let prev = hashIndex(dayKey(dayFrom(now, -LOOKBACK_DAYS)), n);
  for (let k = 1 - LOOKBACK_DAYS; k <= 0; k++) {
    const today = hashIndex(dayKey(dayFrom(now, k)), n);
    prev = today === prev ? (today + 1) % n : today;
  }
  return ids[prev] ?? '';
}

export interface StartState {
  daily: boolean; // the animal of the day is on
  species: string; // the last animal shown
  manual: ManualPick | null;
}

// The animal to open with: the last one shown, or, with the animal of the day on, today's pick unless one was
// picked by hand today.
export function startAnimal(now: Date, ids: readonly string[], s: StartState): string {
  if (!s.daily) return s.species;
  return s.manual && s.manual.day === dayKey(now) ? s.manual.id : dailyPick(now, ids);
}
