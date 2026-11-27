import { describe, expect, it } from 'vitest';
import { dailyPick, dayKey, hashIndex, startAnimal } from '../../src/ui/daily';

const IDS = [
  'butterfly',
  'jellyfish',
  'dragonfly',
  'koi',
  'frog',
  'crane',
  'crab',
  'betta',
  'bee',
  'gecko',
  'swift',
  'manta',
  'firefly',
];

// Noon on each local calendar day from start (inclusive) to end (exclusive).
function* days(start: Date, end: Date): Generator<Date> {
  for (let d = start; d < end; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1, 12)) yield d;
}

describe('dayKey', () => {
  it('writes the local date without zero padding', () => {
    expect(dayKey(new Date(2026, 0, 5, 23, 59))).toBe('2026-1-5');
    expect(dayKey(new Date(2026, 10, 27, 0, 0))).toBe('2026-11-27');
  });
});

describe('hashIndex', () => {
  it('is FNV-1a reduced modulo n', () => {
    // FNV-1a of the empty string is the offset basis; of "a" it is 0xe40c292c
    expect(hashIndex('', 1e9)).toBe(2166136261 % 1e9);
    expect(hashIndex('a', 2 ** 32 - 1)).toBe(0xe40c292c % (2 ** 32 - 1));
  });
});

describe('dailyPick', () => {
  // Zones where the clocks change, so 23- and 25-hour days are covered; Node applies a changed TZ at once.
  it.each(['Europe/Berlin', 'America/New_York', 'UTC'])('gives the same animal all day in %s', (tz) => {
    const saved = process.env.TZ;
    process.env.TZ = tz;
    try {
      for (const d of days(new Date(2026, 0, 1, 12), new Date(2031, 0, 1, 12))) {
        const want = dailyPick(d, IDS);
        for (let h = 0; h < 24; h++)
          expect(dailyPick(new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, 30), IDS)).toBe(want);
      }
    } finally {
      if (saved === undefined) delete process.env.TZ;
      else process.env.TZ = saved;
    }
  });

  it('never gives the same animal two days running', () => {
    let prev = '';
    for (const d of days(new Date(2026, 0, 1, 12), new Date(2036, 0, 1, 12))) {
      const pick = dailyPick(d, IDS);
      expect(pick, dayKey(d)).not.toBe(prev);
      prev = pick;
    }
  });

  it('changes at midnight, even after a day that was moved on', () => {
    // 29 and 30 April 2026 hash alike, so 30 April moves on by one, onto what 1 May hashes to. Comparing
    // with the day before's hash (the prototype's rule) gave both 30 April and 1 May the same animal.
    const h = (k: string): number => hashIndex(k, IDS.length);
    expect(h('2026-4-30')).toBe(h('2026-4-29'));
    expect(h('2026-5-1')).toBe((h('2026-4-30') + 1) % IDS.length);
    const before = dailyPick(new Date(2026, 3, 30, 23, 59, 59), IDS);
    const after = dailyPick(new Date(2026, 4, 1, 0, 0, 0), IDS);
    expect(before).toBe(IDS[h('2026-5-1')]);
    expect(after).not.toBe(before);
  });

  it('only ever names a listed animal', () => {
    for (const d of days(new Date(2026, 0, 1, 12), new Date(2026, 3, 1, 12)))
      expect(IDS).toContain(dailyPick(d, IDS));
  });
});

describe('startAnimal', () => {
  const now = new Date(2026, 10, 27, 15, 0);

  it('opens with the last animal when the animal of the day is off', () => {
    expect(startAnimal(now, IDS, { daily: false, species: 'crab', manual: null })).toBe('crab');
    expect(
      startAnimal(now, IDS, { daily: false, species: 'crab', manual: { day: dayKey(now), id: 'koi' } }),
    ).toBe('crab');
  });

  it('opens with the daily pick when it is on', () => {
    expect(startAnimal(now, IDS, { daily: true, species: 'crab', manual: null })).toBe(dailyPick(now, IDS));
  });

  it('lets a pick made by hand today win', () => {
    const manual = { day: dayKey(now), id: 'koi' };
    expect(startAnimal(now, IDS, { daily: true, species: 'crab', manual })).toBe('koi');
  });

  it('ignores a pick made by hand on another day', () => {
    const manual = { day: '2026-11-26', id: 'koi' };
    expect(startAnimal(now, IDS, { daily: true, species: 'crab', manual })).toBe(dailyPick(now, IDS));
  });
});
