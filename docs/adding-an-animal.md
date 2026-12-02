# Adding an animal

Each animal is one file in `src/animals/` that exports a `SpeciesDef`. The engine does the rest: position, rotation, depth, palettes, the Tweaks panel and the picker.

## How it works

- The screen is a fixed grid of cells. Every frame, each animal is sampled at the centre of every nearby cell.
- Each animal is a small function, `sample(x, y, a)`, in the animal's **own coordinates**: units are cells, the animal faces **+x**, and +y is its right-hand side. The engine handles position, rotation and size.
- `sample` says what is in that cell: a **tile** (a coloured square with a small character), a **bare character** (tentacles, wings, legs), a **dot** (eyes), or nothing.
- The whole group shares one travel direction. Each animal steers back toward it, which is why they scatter and then regroup.
- Size comes from depth: each animal gets a random depth, and far ones are smaller, dimmer and slower.
- **Chains:** koi, bettas, geckos and jellyfish are a chain of points. The head leads and each point follows the one in front, so the body bends through turns. For these, x runs along the bent spine.

The types live in `src/engine/types.ts`: `SpeciesDef` is what a file declares, `Animal` is one individual and `WorldApi` is the part of the world a species may use.

## A first animal: the snail

Create `src/animals/snail.ts`:

```ts
import { S } from '../engine/shape';
import type { SpeciesDef } from '../engine/types';

export const snail: SpeciesDef = {
  id: 'snail',
  label: 'Snail',
  dot: '#c9a46b',
  count: 9, // how many on a 1440 × 800 screen at Density 1
  radius: 8, // how far from its centre the engine samples (cells)
  speed: 0.9, // cells per second
  flap: 2, // speed of a.phase, use it for any cycle
  gait: 'Crawling', // names shown in Tweaks
  beatLabel: 'Ripple',
  tweaks: { direction: 10, spread: 0.4, meander: 0.3, hold: 1 }, // this animal's default Tweaks
  palettes: {
    // dark → light
    main: ['#3b2a14', '#6e5026', '#a37a3c', '#d4ab68', '#f3dcb0'],
    shell: ['#2a1d3a', '#4d3570', '#7a59a8', '#b394db'],
  },
  ramp: '.:o', // characters used on plain tiles
  sample(x, y, a) {
    // eye stalks: loose characters, drawn as - / | \ along their direction
    if (S.capsule(x, Math.abs(y), 4.2, 0.5, 6, 1.4, 0.3) < 0) {
      return { bare: true, ang: 0.45 * Math.sign(y), tone: 0.9 };
    }
    // shell with rings
    const shell = S.circle(x, y, -0.8, 0, 3.2);
    if (shell < 0) return { hue: 'shell', tone: Math.sin(Math.hypot(x + 0.8, y) * 2.6) > 0.3 ? 0.9 : 0.35 };
    // foot, rippling with a.phase
    const foot = S.capsule(x, y, -4.2, 0, 4.2, 0, 1.3 + 0.15 * Math.sin(a.phase + x));
    if (foot < 0) return { tone: 0.55 };
    return null; // nothing in this cell
  },
};
```

Then register it in `src/animals/index.ts`: import it and add it to the `ANIMALS` list. The list is the picker order, and the number keys 1–9 and 0 follow the first ten entries. Run `npm run dev` and the snail appears in the picker.

Tip: turn **Size** up and **Density** down in Tweaks while you shape a new creature.

## What `sample` can return

| Return                                       | Draws                                                                                                    |
| -------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `null`                                       | nothing                                                                                                  |
| `{ tone, hue?, glyph? }`                     | a tile. `tone` 0–1 picks the shade, `hue` picks a palette (default `main`), `glyph` forces the character |
| `{ tone, ang }`                              | a tile whose character is a line (`- / \| \`) pointing along local angle `ang`                           |
| `{ bare: true, tone, glyph or ang, alpha? }` | a loose character with no tile                                                                           |
| `{ dot: true, color? }`                      | a small round dot, for eyes                                                                              |

The result types are `TileResult`, `BareResult` and `DotResult` in `src/engine/types.ts`.

## Shape helpers (`S`)

Import `S` from `src/engine/shape.ts`. Each shape returns a distance that is negative inside the shape.

| Helper                                | Shape                                                      |
| ------------------------------------- | ---------------------------------------------------------- |
| `S.circle(x, y, cx, cy, r)`           | circle                                                     |
| `S.ellipse(x, y, cx, cy, rx, ry)`     | ellipse                                                    |
| `S.capsule(x, y, ax, ay, bx, by, r)`  | rounded line: bodies, legs, antennae                       |
| `S.tri(x, y, x0, y0, x1, y1, x2, y2)` | triangle: fins, wings                                      |
| `Math.min(a, b)` / `Math.max(a, -b)`  | join two shapes / cut b out of a                           |
| `S.smin(a, b, k)`                     | soft join                                                  |
| `S.spot(x, y, a)`                     | a stable random 0–1 per cell of this individual, for spots |
| `S.hash(i, j, k)`                     | random 0–1 from integers, for flicker                      |

`S` also has small maths helpers (`clamp`, `mix`, `smooth`, `angDiff`, `noise`, `pick`, `rnd`). `src/animals/helpers.ts` has a few more that several animals share, such as `ease`, `near` and `some`.

## Tricks

- **Symmetry:** use `Math.abs(y)` and design one side.
- **Flapping:** squash a wing with `a.phase`, for example `wy = Math.abs(y) / (0.45 + 0.55 * Math.abs(Math.cos(a.phase)))`.
- **Swimming:** shift y by `Math.sin(a.phase + x * k) * amp`, with `amp` growing toward the tail.
- **Bendy bodies:** add `chain: { n: 11, spacing: 1.4 }` and write the shape along x from the nose (around x = 1) back to the tail (negative x). See `koi.ts`, `betta.ts` and `gecko.ts`. `bend` sets the most one joint may bend.
- **Individual looks:** `init(a, w)` runs once per animal. Pick a pattern there, then use it and `a.seed` in `sample` (see the koi's five patterns). Per-animal fields can have any name; keep them unique to your species.
- **Overall size:** `unit: 1.3` scales the whole animal without touching the shape numbers.

## Behaviour hooks

All hooks are optional except `sample`.

- **`update(a, dt, w)`** runs every frame. Set `a.speedMul`, `a.flapMul`, `a.holdMul`, or override `a.want` (the angle it steers toward). `w.state` is scratch space shared by the species; it resets when the animal changes (add your fields to `SpeciesState` in `types.ts`). `eats: true` makes clicks drop food.
- **`hover(a, dt, w)`** runs every frame while the cursor is active. `a.md` is the distance to it in cells, `a.mrank` is 0 for the nearest animal, `w.toMouse(a)` is the angle toward it, `w.orbit(a, R)` is a heading for circling it at radius R, and `w.shy(a, dt, reach, strength)` is the default lean-away. Without a `hover`, animals just lean away.
- **`click(w, px, py)`** runs on a click (px, py in cells). Return `true` to replace the default scatter, or nothing to add to it. `w.scatter(px, py, radius, kick)` is the default.
- **`trail(a, dt, w)`** leaves a wake: call `w.emit(a, localX, localY, char, tone, life, decay)` for a fading character behind it.
- **`hint`** is accepted but not shown on the page: the interactions are left for people to discover.

## Turning

- Never set `a.h` yourself. Set `a.want` (and `a.holdMul` for urgency), or call `w.flee(a, angle, seconds)`. The engine eases every turn in and out; `maxTurn` (radians per second) and `agility` on the species set how sharp it can be.
- **Quick turns:** `turnGain` sets how hard an animal closes the last of a turn, and `fleeTurn` the turn rate when startled. See `frog.ts` and `dragonfly.ts`.
- **Flight:** `turnRadius` (in body units) stops an animal turning tighter than that at any speed, so it banks round in a wide curve instead of pivoting. `w.skirt(a, dt)` is the matching cursor reaction: curve round a cursor that is far enough ahead; ignore one that is behind, on top or too close to fly round. See `crane.ts` and `swift.ts`.
- **Sideways walkers:** `face: -Math.PI / 2` draws the animal turned a quarter turn from its travel direction. Each animal carries its own copy as `a.face`, which it may flip (turning `a.h` half a turn) to lead with its other side instead of turning round. See `crab.ts`.
- **Chains:** `w.straighten(a, rate, dt)` eases a chain body out straight behind the head.
- **Growing:** `w.grow(a, amount)` moves an animal a little toward full size; it eases there over a few seconds.

## Checks

Run `npm run check` before committing. The golden tests pin the shipped animals' behaviour to recorded fixtures, so a new species file must not change any existing one.
