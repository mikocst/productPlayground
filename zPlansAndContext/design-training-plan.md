# Prototype: Design Training — Playground Plan

Generates a constrained product design or strategy challenge by combining a target fundamental, a domain scenario, a user persona, an edge case and a banned UI pattern. You can lock a fundamental, copy the card as Markdown and mark it practiced. Practice history weights future draws toward fundamentals you haven't practiced recently in the current mode.

Slug: `design-training` → `/prototypes/design-training` (private; `hidden: false`, `public: false`).

## Changes from the original plan

| Original | Playground |
|---|---|
| Vite + `@tailwindcss/vite` | Next.js 16 App Router route under `app/prototypes/design-training/`; existing Tailwind v4 PostCSS setup |
| `src/types`, `src/data`, `src/engine`, `src/components` | Colocated in the prototype folder (layout below) |
| Vitest | No new dependency. Data integrity and engine checks run as a `tsx` script, following `scripts/goldfish-parity.ts` |
| `npx tsc --noEmit`, `npx vitest run`, build | `npm run lint`, `npm run typecheck`, `npm run build` and `npx tsx scripts/design-training-check.ts` |
| Raw `localStorage` | Loaded after mount, wrapped in try/catch, under a namespaced key, parsed with type guards |
| Random first card | First render is deterministic (empty state or a fixed seed); the first random draw happens after mount, so server and client output match |
| Generic styling | Shared `components/ui` (Button, Tabs, Badge), semantic tokens, a centered `max-w-2xl` column, 44px tap targets |

The original constraints carry over unchanged: strict TypeScript with no `any` and no unsafe `as`; prop-based `ref` (no `forwardRef`); no React in engine files; no prompt data in components; persona exclusion; tag integrity; full keyboard support with ARIA labels; Copy as Markdown.

## File Structure

```text
app/prototypes/design-training/
  page.tsx                 thin: renders <DesignTraining />
  metadata.json
  HOW_IT_WORKS.md
  types.ts                 ChallengeMode, StructuralTag, Fundamental, Domain, Persona,
                           Friction, ChallengeCard, PracticeLogEntry (single source of truth)
  config.ts                STORAGE_KEY = "design-training:practice-log", weighting constants
  data/
    fundamentals.ts        typed seed arrays; no React
    domains.ts
    personas.ts
    frictions.ts           kind: "edge_case" | "banned_pattern"
  rng.ts                   seeded PRNG (pure)
  weighting.ts             inverse-recency weights from PracticeLogEntry[] and a passed-in `now`
  match.ts                 tag intersection plus persona.excludedTags exclusion
  assemble.ts              (mode, lock, log, rng, now) → ChallengeCard | null
  markdown.ts              ChallengeCard → Markdown string
  storage.ts               loadLog/saveLog/clearLog; try/catch; type-guarded parse
  useDesignTraining.ts   state hook: mode, lock, card, log; loads storage after mount
  DesignTraining.tsx     layout: control panel + card
  ControlPanel.tsx         mode toggle, fundamental lock, Generate, Reset
  ChallengeCardView.tsx    the card, Copy as Markdown, Mark complete
  PracticeHistory.tsx      practiced counts / last-practiced per fundamental, clear history
scripts/
  design-training-check.ts   integrity + engine assertions; exits non-zero on failure
public/thumbnails/design-training.png
```

Engine files (`types`, `config`, `data/*`, `rng`, `weighting`, `match`, `assemble`, `markdown`) import nothing from React or Next, so the check script can import them directly. `storage.ts` touches only `localStorage`.

## Engine

- **Determinism:** every pure function receives `rng` and `now`; none calls `Math.random()` or `Date.now()`. The hook supplies both.
- **Weighting:** tracked per fundamental and mode. Weight = f(time since that fundamental was last practiced in the current mode), with never-practiced pairs weighted highest. Practicing "Visual hierarchy" in design mode does not lower its weight in strategy mode. Constants live in `config.ts`. A locked fundamental skips weighting.
- **Mode filtering:** each fundamental lists the modes it applies to (`modes: ChallengeMode[]`). A draw, and the lock selector, only offer fundamentals for the current mode.
- **Matching:** domains must share at least one tag with the fundamental. Personas must share a tag with the domain, and no tag in `persona.excludedTags` may appear in `domain.tags`. Edge case and banned pattern each come from frictions that share a tag with the domain. Frictions may also carry fundamental tags; a friction that overlaps both the domain and the fundamental is weighted higher, so the most specific constraint usually wins while broad ones remain as fallbacks.
- **Failure:** `assemble` returns `null` rather than throwing. The UI shows an inline message. The integrity check should make this unreachable.

## Seed Data

| Set | Count | Notes |
|---|---|---|
| Fundamentals | the full catalog, about 60 | every core fundamental across both modes, each tagged with its modes (below) |
| Domains | 50 | scenarios across consumer, enterprise, health, finance, civic, education, hardware/IoT, marketplaces and so on |
| Personas | 50 | each has `tags` and `excludedTags`, covering a range of abilities, contexts, devices, skill levels and constraints |
| Frictions | 100 | 50 `edge_case` (both modes), 50 `banned_pattern`: 30 UI patterns for design and 20 banned moves for strategy ("No paid acquisition"); each one specific (e.g. "the user loses connection mid-payment", "no modal dialogs") with narrow tags, plus a few general fallbacks so every domain has at least 2 of each |

Fundamentals, grouped as a starting outline (final wording happens during implementation):
- **Design:** visual hierarchy, typography, color and contrast, layout and grid, spacing and rhythm, Gestalt grouping, affordance and signifiers, feedback, interaction states, consistency, progressive disclosure, information architecture, navigation and wayfinding, recognition over recall, cognitive load, Hick's law, Fitts's law, mental models, error prevention, error recovery, forms and input, empty states, loading and latency, onboarding, microcopy and content design, data visualization, motion and transitions, responsive and adaptive layout, accessibility, internationalization, density, defaults, undo and reversibility, trust and safety signals.
- **Strategy:** problem framing, jobs to be done, research synthesis, opportunity sizing, value proposition, positioning, competitive analysis, prioritization, scope and MVP definition, success metrics, North Star metric, activation, retention, monetization and pricing, growth loops, experimentation, roadmapping, trade-off analysis, stakeholder alignment, risk assessment, build vs buy, platform and ecosystem thinking, ethics and unintended consequences, sunsetting and migration.
- Some fundamentals, such as onboarding, accessibility and trade-off analysis, belong to both modes.

Each set gets its own file in `data/`. At this size, the integrity check is what keeps the tag coverage honest.

## Integrity Check (`scripts/design-training-check.ts`)

Replaces the Vitest suite. It asserts:
1. Every Fundamental matches at least 2 Domains.
2. Every Domain matches at least 1 Persona after exclusions, at least 2 `edge_case` and at least 2 `banned_pattern` frictions.
3. IDs are unique within each array.
4. Over N seeded draws per mode and per locked fundamental, `assemble` never returns `null` and never pairs an excluded persona.
5. The same seed gives the same card.
6. Weighting puts never-practiced (fundamental, mode) pairs above recently practiced ones, and practicing in one mode leaves the other mode's weight unchanged.
7. The Markdown output contains every card field.
8. Every fundamental has at least one mode, and each mode has enough fundamentals to draw from.

## UI

- **Layout:** one centered `max-w-2xl` column. On mobile (375px), controls stack above the card. From `sm:` up, the control panel sits beside the card.
- **Control panel:** mode toggle (shared Tabs, design / strategy), fundamental lock (select with a "Any" option), **Generate** (this panel's Surprise Me), **Reset** (clears the lock and mode; history is left alone).
- **Card:** fundamental, domain, persona, edge case, banned pattern, each labelled as text. Actions: **Copy as Markdown** and **Mark complete**.
- **Feedback:** copy and complete results go to an `aria-live="polite"` region. Clipboard calls are wrapped in try/catch, with a visible message if the copy fails.
- **Practice history:** a compact list below the card, showing count and last-practiced date per fundamental for each mode, plus a "Clear history" action that asks for confirmation.
- **Styling:** semantic tokens only; no hardcoded colors, inline color styles or dark-only classes. No decorative icons. An icon-only button on mobile may gain a text label at `sm:`.
- **Accessibility:** every control is reachable by keyboard and shows a `:focus-visible` ring (via the shared components). Tap targets are at least 44px. The lock select has a visible label.
- **Motion:** a short ease-out reveal on each new card; none under `prefers-reduced-motion`; no springs (nothing physical moves). Check in the browser that the reveal actually runs.

## Persistence

- Key: `design-training:practice-log`. Value: `PracticeLogEntry[]` (`{ fundamentalId, mode, completedAt }`).
- Load in an effect after mount. Until then, show history as empty or a skeleton, matching the server render.
- Parse with a type guard: discard malformed entries and drop unknown `fundamentalId`s.

## AI / APIs

None. Everything runs on the client, with no API routes and no keys. `HOW_IT_WORKS.md` says so under AI Usage.

## Delivery Workflow

1. Branch from `main` (e.g. `design-training`); the current branch `goldfish-tester-2` is not used.
2. Build in phases: types and seed data → engine and check script → hook and UI → docs.
3. Write `metadata.json` (`title`, `description`, `tags: ["design", "strategy", "practice", "training"]`, `createdAt`, `updatedAt` as an ISO timestamp, `hidden: false`, `public: false`). Update `updatedAt` on every edit.
4. Write `HOW_IT_WORKS.md` with every required section: What It Does, ASCII Architecture, Frontend/API, AI Usage, Key Dependencies, Component Tree, Error Handling, File Structure.
5. Run `npm run lint`, `npm run typecheck`, `npm run build` and the check script.
6. Capture the thumbnail with `npm run thumbs` and inspect the image.
7. Commit everything in one commit, push, open a PR, and end with the preview link.

Not in scope: a create button or create API, a public `/p/` route, and OG assets (those come only if it is made public later).

## Decisions

- Name: **Design Training**, slug `design-training`.
- Seed data: 65 fundamentals (40 design, 31 strategy, 6 in both), 50 domains, 50 personas, 100 specific frictions (50 edge cases, 30 banned UI patterns, 20 banned strategy moves).
- An `adult_only` tag lets persona exclusions keep children and teens away from dating and trading.
- Mark complete counts per fundamental **and** mode.
