# Design Training

## What It Does
Generates a constrained practice challenge for product design or product strategy. Each card combines:
- **Fundamental**: the skill to practice, such as visual hierarchy or pricing, with a one-line focus.
- **Domain**: the product scenario, written as the brief ("Design a public transit trip planner.").
- **Persona**: who it's for, with a line of context.
- **Edge case**: a situation the solution has to survive.
- **Banned pattern** (design) or **banned move** (strategy): one thing you can't use.

Controls (beside the card from `sm` up, stacked above it on mobile):
- **Mode**: Design or Strategy. Each mode draws only from its own fundamentals, and a strategy card bans a move ("No paid acquisition") rather than a UI pattern.
- **Fundamental**: Any, or one fundamental to lock. A lock that doesn't exist in the new mode is cleared on a mode switch.
- **Generate** (this panel's Surprise me) draws a new card. **Reset** returns to Design, unlocked, and draws a new card. Practice history is kept.

On the card:
- **Copy as Markdown** copies a ready-to-paste note with a `- [ ] Done` checkbox.
- **Mark complete** logs the fundamental *for the current mode*.

Practice history lists what you've practiced in the current mode, with a count and last date. "Clear history" asks for confirmation and clears both modes.

**Weighting.** When unlocked, fundamentals are drawn by inverse recency, per fundamental and mode:
- never practiced in this mode: 1.25
- just practiced: 0.1, rising linearly to 1 over 14 days

Practicing a fundamental in Design doesn't lower its weight in Strategy.

## ASCII Architecture
```text
 data/*.ts  (65 fundamentals · 50 domains · 50 personas · 100 frictions, all tagged)
      │
      ▼
 assemble(dataset, { mode, lockedId, log, seed, now })            pure, seeded (mulberry32)
   1. fundamental  = lock ?? weightedPick(mode's fundamentals, recencyWeight(lastPracticed))
   2. domain       = weightedPick(domains sharing a tag, by shared-tag count)
   3. persona      = pick(personas sharing a tag with the domain, minus excludedTags hits)
   4. edge case    ┐ weightedPick(frictions of that kind + mode sharing a domain tag,
   5. banned item  ┘   weight = shared domain tags + 2 × shared fundamental tags)
      │
      ▼
 ChallengeCard ──▶ ChallengeCardView ──▶ toMarkdown() ──▶ clipboard
      ▲
 useDesignTraining  ◀──▶ localStorage "design-training:practice-log:v1"  (after mount)
```

Matching is tag intersection over a fixed `StructuralTag` vocabulary (`types.ts`). A persona is never paired with a domain carrying one of its `excludedTags`: an 8-year-old never meets trading or payments, and a teen never meets dating or trading (`adult_only`).

## Frontend/API
- `/prototypes/design-training`: a single client page.
- No API routes. Everything runs in the browser.
- The first render (server and client) shows a skeleton card. After mount, the hook loads the log and draws the first card, so hydration never sees random or stored output.

## AI Usage
None. Prompts are assembled from typed seed data by a deterministic engine.

## Key Dependencies
- `motion`: card reveal (0.2s ease-out fade and 6px lift) and the mode pill (shared `layoutId`, 0.3s easeInOut). Both are instant under `prefers-reduced-motion`.
- Shared `components/ui/button`, `cn`, and theme tokens.
- `lucide-react`: the select chevron.

## Component Tree
```text
page.tsx
└─ DesignTraining (useDesignTraining)
   ├─ ControlPanel
   │  ├─ ModeToggle (native radios)
   │  ├─ select "Fundamental"
   │  └─ Generate · Reset
   ├─ ChallengeCardView ─ CardSkeleton | Card (Copy as Markdown · Mark complete)
   ├─ status line (aria-live)
   └─ PracticeHistory (Clear history → confirm)
```

## Error Handling
- `assemble` returns `null` instead of throwing, and the card area shows an inline alert. The integrity check keeps this unreachable for the shipped data.
- Every localStorage access is wrapped in try/catch. A blocked save still logs the completion for the visit and says so.
- The stored log is parsed with type guards. Malformed entries, unknown modes and fundamentals that no longer exist are dropped. It keeps the last 500 entries.
- A clipboard failure is reported in the status line.

**Integrity check:** `npx tsx scripts/design-training-check.ts` asserts:
- unique ids
- every fundamental matches 2+ domains
- every domain has an eligible persona, and 2+ edge cases and 2+ banned items in each mode
- 10+ fundamentals per mode
- thousands of seeded draws (free and every lock) never return `null` or pair an excluded persona
- the same seed gives the same card
- recency weighting is per mode, and just-practiced fundamentals are drawn rarely
- the Markdown contains every field
- the storage parser drops junk

## File Structure
```text
app/prototypes/design-training/
  page.tsx · metadata.json · HOW_IT_WORKS.md
  types.ts              unions (ChallengeMode, StructuralTag, FrictionKind) and entities
  config.ts             storage key, labels, weighting constants
  data/                 fundamentals.ts · domains.ts · personas.ts · frictions.ts · index.ts
  rng.ts                mulberry32, weightedPick, pick
  match.ts              tag intersection and exclusion
  weighting.ts          lastPracticed, recencyWeight, practiceStats
  assemble.ts           card assembly
  markdown.ts           brief and Markdown export
  storage.ts            guarded localStorage and log parsing
  useDesignTraining.ts  page state
  styles.ts             shared token-based class strings
  DesignTraining.tsx · ControlPanel.tsx · ModeToggle.tsx · ChallengeCardView.tsx · PracticeHistory.tsx
scripts/design-training-check.ts
```
Engine files (`types`, `config`, `data`, `rng`, `match`, `weighting`, `assemble`, `markdown`, `storage`) import nothing from React.
