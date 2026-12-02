// Tag intersection and exclusion. Pure.

import type { ChallengeMode, Domain, Friction, FrictionKind, Fundamental, Persona, StructuralTag } from "./types";

export function sharedTags(a: readonly StructuralTag[], b: readonly StructuralTag[]): number {
  let n = 0;
  for (const tag of a) if (b.includes(tag)) n++;
  return n;
}

export function fundamentalsForMode(fundamentals: readonly Fundamental[], mode: ChallengeMode): Fundamental[] {
  return fundamentals.filter((f) => f.modes.includes(mode));
}

export function domainsFor(fundamental: Fundamental, domains: readonly Domain[]): Domain[] {
  return domains.filter((d) => sharedTags(fundamental.tags, d.tags) > 0);
}

/** A persona never meets a domain carrying one of its excluded tags. */
export function isExcluded(persona: Persona, domain: Domain): boolean {
  return persona.excludedTags.some((tag) => domain.tags.includes(tag));
}

export function personasFor(domain: Domain, personas: readonly Persona[]): Persona[] {
  return personas.filter((p) => sharedTags(p.tags, domain.tags) > 0 && !isExcluded(p, domain));
}

export function frictionsFor(domain: Domain, frictions: readonly Friction[], kind: FrictionKind, mode: ChallengeMode): Friction[] {
  return frictions.filter((f) => f.kind === kind && f.modes.includes(mode) && sharedTags(f.tags, domain.tags) > 0);
}
