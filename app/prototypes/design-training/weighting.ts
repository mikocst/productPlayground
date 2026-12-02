// Inverse-recency weighting, per fundamental and mode. Pure: `now` is passed in.

import { FLOOR_WEIGHT, NEVER_WEIGHT, RECOVERY_MS } from "./config";
import type { ChallengeMode, PracticeLogEntry } from "./types";

/** The most recent completion of each fundamental in one mode. */
export function lastPracticed(log: readonly PracticeLogEntry[], mode: ChallengeMode): Map<string, number> {
  const last = new Map<string, number>();
  for (const entry of log) {
    if (entry.mode !== mode) continue;
    const prev = last.get(entry.fundamentalId);
    if (prev === undefined || entry.completedAt > prev) last.set(entry.fundamentalId, entry.completedAt);
  }
  return last;
}

/** Never practiced: NEVER_WEIGHT. Just practiced: FLOOR_WEIGHT, rising linearly to 1 over RECOVERY_MS. */
export function recencyWeight(lastAt: number | undefined, now: number): number {
  if (lastAt === undefined) return NEVER_WEIGHT;
  const elapsed = Math.max(0, now - lastAt);
  return Math.min(1, Math.max(FLOOR_WEIGHT, elapsed / RECOVERY_MS));
}

export type PracticeStat = { count: number; lastAt: number };

/** Count and last completion per fundamental, for one mode. */
export function practiceStats(log: readonly PracticeLogEntry[], mode: ChallengeMode): Map<string, PracticeStat> {
  const stats = new Map<string, PracticeStat>();
  for (const entry of log) {
    if (entry.mode !== mode) continue;
    const prev = stats.get(entry.fundamentalId);
    stats.set(entry.fundamentalId, prev
      ? { count: prev.count + 1, lastAt: Math.max(prev.lastAt, entry.completedAt) }
      : { count: 1, lastAt: entry.completedAt });
  }
  return stats;
}
