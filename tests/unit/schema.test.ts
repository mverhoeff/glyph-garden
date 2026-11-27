import { describe, expect, it } from 'vitest';
import { registerAnimals } from '../../src/animals';
import { defaultsFor, groupsFor } from '../../src/ui/tweaks/schema';
import { BASE_TWEAKS } from '../golden/protocol';

const species = registerAnimals();
const keysOf = (sp: (typeof species)[number]): string[] =>
  groupsFor(sp).flatMap(([, items]) => items.map((it) => it.k));

describe('tweaks schema', () => {
  for (const sp of species) {
    describe(sp.id, () => {
      it('lists every default in exactly one group', () => {
        const keys = keysOf(sp);
        expect(new Set(keys).size).toBe(keys.length);
        expect(keys.sort()).toStrictEqual(Object.keys(defaultsFor(sp)).sort());
      });

      it('has Feeding only when it eats', () => {
        const titles = groupsFor(sp).map(([title]) => title);
        expect(titles.includes('Feeding')).toBe(Boolean(sp.eats));
        expect('foodRange' in defaultsFor(sp)).toBe(Boolean(sp.eats));
      });

      it('names the gait group and beat slider after the animal', () => {
        const gait = groupsFor(sp)[1];
        expect(gait?.[0]).toBe(sp.gait);
        expect(gait?.[1][1]?.label).toBe(sp.beatLabel);
      });
    });
  }

  it('starts every tweak at the shared base value before an animal overrides it', () => {
    const sp = species[0];
    if (!sp) throw new Error('no animals');
    const items = groupsFor({ ...sp, eats: false }).flatMap(([, it]) => it);
    expect(Object.fromEntries(items.map((it) => [it.k, it.def]))).toStrictEqual(BASE_TWEAKS);
  });

  it('keeps every slider default inside its range and every toggle boolean', () => {
    const sp = species.find((s) => s.eats);
    if (!sp) throw new Error('no animal eats');
    for (const [, items] of groupsFor(sp))
      for (const it of items) {
        if (it.bool) expect(typeof it.def).toBe('boolean');
        else {
          expect(it.def).toBeGreaterThanOrEqual(it.min);
          expect(it.def).toBeLessThanOrEqual(it.max);
        }
      }
  });
});
