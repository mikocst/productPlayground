// Randomize (this inspector's Surprise me): seeded, within plausible sub-ranges, snapped to each row's step.

import { getAt, parsePath, setAt } from "./paths";
import { rangeFor, rowsForState, snap } from "./registry";
import { setEase } from "./transition";
import { EASE_NAMES, STATE_NAMES, type EaseChoice, type ParamPath, type TransitionKey, type ValueKey, type Variant } from "./types";

export type Rng = () => number;

/** mulberry32: small, fast, good enough for picking values. */
export function mulberry32(seed: number): Rng {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Narrower than the slider ranges, so a surprise is still something you'd ship. */
const PLAUSIBLE: Record<ValueKey | TransitionKey, [number, number]> = {
  opacity: [0, 1],
  x: [-24, 24],
  y: [-40, 40],
  scale: [0.9, 1.1],
  rotate: [-8, 8],
  duration: [0.15, 0.8],
  visualDuration: [0.2, 0.8],
  bounce: [0, 0.5],
  stiffness: [100, 800],
  damping: [10, 40],
  mass: [0.5, 2],
};

const CHOICES: readonly EaseChoice[] = [...EASE_NAMES, "spring"];

export function randomizeVariant(variant: Variant, seed: number): Variant {
  const rng = mulberry32(seed);
  let next = variant;
  for (const state of STATE_NAMES) {
    if (!next.spec[state]) continue;
    next = setEase(next, state, CHOICES[Math.floor(rng() * CHOICES.length)]);
    let spec = next.spec;
    for (const row of rowsForState(state)) {
      if (getAt(spec, row.path) === undefined) continue;
      spec = setAt(spec, row.path, randomValue(row.path, rng));
    }
    next = { ...next, spec };
  }
  return next;
}

function randomValue(path: ParamPath, rng: Rng): number {
  const p = parsePath(path);
  const range = rangeFor(path);
  if (!p || !range) return 0;
  const [lo, hi] = PLAUSIBLE[p.key];
  return snap(lo + rng() * (hi - lo), range);
}
