// Seed-data integrity and engine checks for the Design Training prototype.
// Usage: npx tsx scripts/design-training-check.ts   (exits 1 on any failure)

import { assemble } from "../app/prototypes/design-training/assemble";
import { RECOVERY_MS } from "../app/prototypes/design-training/config";
import { DATASET } from "../app/prototypes/design-training/data";
import { toMarkdown } from "../app/prototypes/design-training/markdown";
import { domainsFor, frictionsFor, fundamentalsForMode, isExcluded, personasFor } from "../app/prototypes/design-training/match";
import { parseLog } from "../app/prototypes/design-training/storage";
import { CHALLENGE_MODES, type PracticeLogEntry } from "../app/prototypes/design-training/types";
import { lastPracticed, recencyWeight } from "../app/prototypes/design-training/weighting";

const { fundamentals, domains, personas, frictions } = DATASET;
const failures: string[] = [];
const fail = (message: string) => failures.push(message);
const MIN_FRICTIONS_PER_KIND = 2;
const MIN_FUNDAMENTALS_PER_MODE = 10;
const DRAWS = 400;
const NOW = Date.UTC(2026, 11, 2);

// 1–3: coverage and uniqueness
for (const [label, items] of [["fundamental", fundamentals], ["domain", domains], ["persona", personas], ["friction", frictions]] as const) {
  const seen = new Set<string>();
  for (const item of items) {
    if (seen.has(item.id)) fail(`duplicate ${label} id: ${item.id}`);
    seen.add(item.id);
  }
}

for (const f of fundamentals) {
  if (f.modes.length === 0) fail(`fundamental ${f.id} has no mode`);
  const matches = domainsFor(f, domains).length;
  if (matches < 2) fail(`fundamental ${f.id} matches ${matches} domain(s), needs 2`);
}

for (const d of domains) {
  if (personasFor(d, personas).length < 1) fail(`domain ${d.id} has no eligible persona`);
  for (const mode of CHALLENGE_MODES) {
    for (const kind of ["edge_case", "banned_pattern"] as const) {
      const n = frictionsFor(d, frictions, kind, mode).length;
      if (n < MIN_FRICTIONS_PER_KIND) fail(`domain ${d.id} has ${n} ${kind} in ${mode} mode, needs ${MIN_FRICTIONS_PER_KIND}`);
    }
  }
}

for (const mode of CHALLENGE_MODES) {
  const n = fundamentalsForMode(fundamentals, mode).length;
  if (n < MIN_FUNDAMENTALS_PER_MODE) fail(`${mode} mode has ${n} fundamentals, needs ${MIN_FUNDAMENTALS_PER_MODE}`);
}

// 4: seeded draws, free and locked, never fail and never pair an excluded persona
for (const mode of CHALLENGE_MODES) {
  const locks = [null, ...fundamentalsForMode(fundamentals, mode).map((f) => f.id)];
  for (const lockedId of locks) {
    const draws = lockedId === null ? DRAWS : 20;
    for (let seed = 1; seed <= draws; seed++) {
      const card = assemble(DATASET, { mode, lockedId, log: [], seed, now: NOW });
      if (!card) { fail(`assemble returned null (mode ${mode}, lock ${lockedId}, seed ${seed})`); continue; }
      if (lockedId !== null && card.fundamental.id !== lockedId) fail(`lock ignored: ${lockedId}`);
      if (!card.fundamental.modes.includes(mode)) fail(`fundamental ${card.fundamental.id} drawn outside its modes`);
      if (isExcluded(card.persona, card.domain)) fail(`excluded pairing: ${card.persona.id} × ${card.domain.id}`);
      if (!card.edgeCase.modes.includes(mode) || !card.bannedPattern.modes.includes(mode)) fail(`friction drawn outside its modes (seed ${seed})`);
    }
  }
}

// 5: determinism
const a = assemble(DATASET, { mode: "design", lockedId: null, log: [], seed: 42, now: NOW });
const b = assemble(DATASET, { mode: "design", lockedId: null, log: [], seed: 42, now: NOW });
if (JSON.stringify(a) !== JSON.stringify(b)) fail("same seed produced different cards");

// 6: inverse recency, per fundamental and mode
const target = fundamentals.find((f) => f.modes.includes("design") && f.modes.includes("strategy"));
if (!target) fail("no fundamental in both modes to test weighting");
else {
  const log: PracticeLogEntry[] = [{ fundamentalId: target.id, mode: "design", completedAt: NOW - 1000 }];
  const designWeight = recencyWeight(lastPracticed(log, "design").get(target.id), NOW);
  const strategyWeight = recencyWeight(lastPracticed(log, "strategy").get(target.id), NOW);
  const neverWeight = recencyWeight(undefined, NOW);
  if (!(neverWeight > designWeight)) fail("never-practiced should outweigh just-practiced");
  if (strategyWeight !== neverWeight) fail("practicing in design mode changed the strategy weight");
  if (!(recencyWeight(NOW - RECOVERY_MS / 2, NOW) > designWeight)) fail("weight should recover over time");

  // A just-practiced fundamental should come up far less often than its share.
  const pool = fundamentalsForMode(fundamentals, "design");
  let hits = 0;
  for (let seed = 1; seed <= 4000; seed++) {
    if (assemble(DATASET, { mode: "design", lockedId: null, log, seed, now: NOW })?.fundamental.id === target.id) hits++;
  }
  if (hits / 4000 > 0.5 / pool.length) fail(`just-practiced fundamental drawn ${hits}/4000 times`);
}

// 7: Markdown has every field
if (a) {
  const md = toMarkdown(a);
  for (const text of [a.fundamental.name, a.domain.name, a.persona.name, a.edgeCase.text, a.bannedPattern.text]) {
    if (!md.includes(text)) fail(`markdown is missing "${text}"`);
  }
}

// Storage parsing drops malformed and unknown entries.
const ids = new Set(fundamentals.map((f) => f.id));
const parsed = parseLog([
  { fundamentalId: fundamentals[0].id, mode: "design", completedAt: 1 },
  { fundamentalId: "gone", mode: "design", completedAt: 1 },
  { fundamentalId: fundamentals[0].id, mode: "nope", completedAt: 1 },
  "junk",
  null,
], ids);
if (parsed.length !== 1) fail(`parseLog kept ${parsed.length} entries, expected 1`);
if (parseLog({ not: "an array" }, ids).length !== 0) fail("parseLog accepted a non-array");

const counts = `${fundamentals.length} fundamentals (design ${fundamentalsForMode(fundamentals, "design").length}, strategy ${fundamentalsForMode(fundamentals, "strategy").length}), ${domains.length} domains, ${personas.length} personas, ${frictions.length} frictions`;
if (failures.length) {
  console.error(`✗ ${failures.length} failure(s) — ${counts}`);
  for (const message of failures.slice(0, 60)) console.error(`  - ${message}`);
  process.exit(1);
}
console.log(`✓ all checks passed — ${counts}`);
