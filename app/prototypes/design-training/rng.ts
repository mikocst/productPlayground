// Seeded randomness. Pure: same seed, same sequence.

export type Rng = () => number;

/** mulberry32: small, fast, good enough for picking prompts. */
export function mulberry32(seed: number): Rng {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Picks one item in proportion to its weight. Returns null for an empty list or all-zero weights. */
export function weightedPick<T>(items: readonly T[], weight: (item: T) => number, rng: Rng): T | null {
  const weights = items.map((item) => Math.max(0, weight(item)));
  const total = weights.reduce((sum, w) => sum + w, 0);
  if (items.length === 0 || total <= 0) return null;
  let roll = rng() * total;
  for (let i = 0; i < items.length; i++) {
    roll -= weights[i];
    if (roll < 0) return items[i];
  }
  return items[items.length - 1];
}

export function pick<T>(items: readonly T[], rng: Rng): T | null {
  return weightedPick(items, () => 1, rng);
}
