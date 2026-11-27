import type { Species, Tweaks } from '../../engine/types';

// Every tweak, described once: the panel renders these and defaultsFor() reads their starting values.
// Labels and tooltip texts are the prototype's, word for word.

type KeysOf<V> = { [K in keyof Tweaks]-?: NonNullable<Tweaks[K]> extends V ? K : never }[keyof Tweaks];
export type NumberKey = KeysOf<number>;
export type BoolKey = KeysOf<boolean>;

// A slider. `int` rounds the displayed value.
export interface SliderItem {
  k: NumberKey;
  label: string;
  min: number;
  max: number;
  step: number;
  def: number;
  int?: boolean;
  bool?: undefined;
  tip: string;
}

// An on/off switch.
export interface ToggleItem {
  k: BoolKey;
  label: string;
  bool: true;
  def: boolean;
  tip: string;
}

export type TweakItem = SliderItem | ToggleItem;
export type TweakGroup = readonly [title: string, items: readonly TweakItem[]];

export const MOVEMENT: readonly TweakItem[] = [
  { k: 'density', label: 'Density', min: 0.2, max: 3, step: 0.05, def: 1, tip: 'How many are on screen.' },
  {
    k: 'corner',
    label: 'Corner to corner',
    bool: true,
    def: false,
    tip: 'Travel along the screen diagonal instead of the set direction.',
  },
  {
    k: 'direction',
    label: 'Direction (°)',
    min: 0,
    max: 360,
    step: 1,
    def: 45,
    int: true,
    tip: 'Which way the group travels. 0 is right, 90 is up.',
  },
  { k: 'speed', label: 'Speed', min: 0, max: 4, step: 0.05, def: 1, tip: 'How fast they travel.' },
  {
    k: 'sway',
    label: 'Sway',
    min: 0,
    max: 1,
    step: 0.05,
    def: 0,
    tip: 'How much the whole group drifts left and right of its direction.',
  },
  {
    k: 'spread',
    label: 'Spread',
    min: 0,
    max: 1,
    step: 0.05,
    def: 0.1,
    tip: 'How far individuals fan out from the shared direction.',
  },
  { k: 'size', label: 'Size', min: 0.4, max: 2.5, step: 0.05, def: 1, tip: 'How big the nearest ones are.' },
  {
    k: 'farDepth',
    label: 'Farthest depth',
    min: 0.15,
    max: 1,
    step: 0.01,
    def: 0.33,
    tip: 'How small the farthest ones get. 1 makes them all the same size.',
  },
  {
    k: 'farBias',
    label: 'Far bias',
    min: 0.3,
    max: 3,
    step: 0.05,
    def: 1.3,
    tip: 'Above 1 puts more of them far away.',
  },
  {
    k: 'hold',
    label: 'Hold course',
    min: 0,
    max: 5,
    step: 0.05,
    def: 2,
    tip: 'How quickly they turn back onto the shared direction.',
  },
  {
    k: 'separation',
    label: 'Separation',
    min: 0,
    max: 1000,
    step: 10,
    def: 400,
    int: true,
    tip: 'How much room they keep from each other.',
  },
];

export const GAIT = (sp: Species): readonly TweakItem[] => [
  {
    k: 'meander',
    label: 'Meander',
    min: 0,
    max: 2,
    step: 0.05,
    def: 0.4,
    tip: 'How much each one wobbles around its course.',
  },
  {
    k: 'beat',
    label: sp.beatLabel,
    min: 0,
    max: 3,
    step: 0.05,
    def: 1,
    tip: 'How fast the body animation runs.',
  },
];

export const FEEDING: readonly TweakItem[] = [
  {
    k: 'foodRange',
    label: 'Food range',
    min: 50,
    max: 600,
    step: 10,
    def: 200,
    int: true,
    tip: 'How close a pellet must be (in pixels) before they turn toward it.',
  },
];

export const CURSOR: readonly TweakItem[] = [
  {
    k: 'cursor',
    label: 'React to cursor',
    bool: true,
    def: true,
    tip: 'Whether they notice the cursor at all. Clicks still work when this is off.',
  },
  {
    k: 'cursorReach',
    label: 'Reach',
    min: 0.4,
    max: 2.5,
    step: 0.05,
    def: 1,
    tip: 'How far from the cursor they start to react.',
  },
  {
    k: 'cursorStrength',
    label: 'Strength',
    min: 0,
    max: 2,
    step: 0.05,
    def: 1,
    tip: 'How strongly they react, and how many of them join in.',
  },
];

export const LOOK: readonly TweakItem[] = [
  {
    k: 'hue',
    label: 'Hue shift (°)',
    min: -180,
    max: 180,
    step: 1,
    def: 0,
    int: true,
    tip: 'Rotates every colour around the colour wheel.',
  },
  {
    k: 'shimmer',
    label: 'Shimmer',
    min: 0,
    max: 1,
    step: 0.05,
    def: 0.35,
    tip: 'How much the tiles twinkle lighter and darker.',
  },
  {
    k: 'glyphs',
    label: 'Characters',
    min: 0,
    max: 1,
    step: 0.05,
    def: 0.6,
    tip: 'How visible the characters on the tiles are.',
  },
];

// The panel's sections for one animal, in display order. Only animals that eat get Feeding.
export function groupsFor(sp: Species): readonly TweakGroup[] {
  return [
    ['Movement', MOVEMENT],
    [sp.gait, GAIT(sp)],
    ...(sp.eats ? [['Feeding', FEEDING] as const] : []),
    ['Cursor', CURSOR],
    ['Look', LOOK],
  ];
}

// One animal's defaults: every item's starting value, then the animal's own values on top.
export function defaultsFor(sp: Species): Tweaks {
  const d: Partial<Record<keyof Tweaks, number | boolean>> = {};
  for (const [, items] of groupsFor(sp)) for (const it of items) d[it.k] = it.def;
  // Every required key comes from the groups above; the unit tests check that.
  return Object.assign(d, sp.tweaks) as Tweaks;
}
