// Prompt assembly. Pure and deterministic: (dataset, mode, lock, log, seed, now) → card.

import { FUNDAMENTAL_TAG_BONUS } from "./config";
import { domainsFor, frictionsFor, fundamentalsForMode, personasFor, sharedTags } from "./match";
import { mulberry32, pick, weightedPick } from "./rng";
import type { ChallengeCard, ChallengeMode, Domain, Friction, Fundamental, Persona, PracticeLogEntry } from "./types";
import { lastPracticed, recencyWeight } from "./weighting";

export type Dataset = {
  fundamentals: readonly Fundamental[];
  domains: readonly Domain[];
  personas: readonly Persona[];
  frictions: readonly Friction[];
};

export type AssembleInput = {
  mode: ChallengeMode;
  /** Fundamental id to hold fixed, or null to draw by recency. */
  lockedId: string | null;
  log: readonly PracticeLogEntry[];
  seed: number;
  now: number;
};

function frictionWeight(friction: Friction, domain: Domain, fundamental: Fundamental): number {
  return sharedTags(friction.tags, domain.tags) + FUNDAMENTAL_TAG_BONUS * sharedTags(friction.tags, fundamental.tags);
}

/** Returns null instead of throwing when the data can't make a card; the integrity check keeps that unreachable. */
export function assemble(data: Dataset, input: AssembleInput): ChallengeCard | null {
  const rng = mulberry32(input.seed);
  const pool = fundamentalsForMode(data.fundamentals, input.mode);
  const locked = input.lockedId === null ? null : pool.find((f) => f.id === input.lockedId) ?? null;

  let fundamental = locked;
  if (!fundamental) {
    const last = lastPracticed(input.log, input.mode);
    fundamental = weightedPick(pool, (f) => recencyWeight(last.get(f.id), input.now), rng);
  }
  if (!fundamental) return null;
  const chosen = fundamental;

  // Domains with more tags in common with the fundamental are a closer fit, so they come up more often.
  const domain = weightedPick(domainsFor(chosen, data.domains), (d) => sharedTags(d.tags, chosen.tags), rng);
  if (!domain) return null;

  const persona = pick(personasFor(domain, data.personas), rng);
  const edgeCase = weightedPick(frictionsFor(domain, data.frictions, "edge_case", input.mode), (f) => frictionWeight(f, domain, chosen), rng);
  const bannedPattern = weightedPick(frictionsFor(domain, data.frictions, "banned_pattern", input.mode), (f) => frictionWeight(f, domain, chosen), rng);
  if (!persona || !edgeCase || !bannedPattern) return null;

  return { seed: input.seed, mode: input.mode, fundamental: chosen, domain, persona, edgeCase, bannedPattern };
}
