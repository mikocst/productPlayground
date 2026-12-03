# Prototype: Animation Testing — Playground Plan

Formerly "Aster 5.1". A tuning tool for one animated component. You start with a single variant, duplicate it as B to compare, tweak the numbers in one shared inspector, play both side by side, and keep the one that feels right. An agent can change the structure (transition type, adding or removing states) but never the numbers.

Slug: `animation-testing` → `/prototypes/animation-testing` (private; `hidden: false`, `public: false`).

## Goal

The prototype proves the **tuning loop**: single → duplicate → tweak → compare → keep. Generation and import are faked. A tester should walk away believing that comparing two versions side by side, with ghost ticks and flip, gets an animation to "feels right" faster than editing one version in code.

## Changes from the original plan

| Original | Playground |
|---|---|
| Zustand or `useReducer` | `useReducer` with a pure `reducer.ts`, wrapped in `useAnimationTesting.ts`, like `useDesignTraining`. No new dependency. |
| Unstated file layout | Colocated in `app/prototypes/animation-testing/`. Spec, registry, path, export and reducer files import nothing from React (layout below). |
| Unstated testing | A `tsx` check script, `scripts/animation-testing-check.ts`, following `scripts/design-training-check.ts`. No Vitest. |
| Speed: "check Motion's docs" | Speed is a pure transform of the spec (`scaleTransition`): tween durations divide by speed, visual-duration springs divide `visualDuration`, physics springs scale stiffness by speed² and damping by speed. It doesn't depend on a Motion API and the check script can test it. |
| Last value on a 700ms timer | A gesture runs from `pointerdown` to `pointerup`, or from the first arrow keydown to keyup/blur (this answers the keyboard question). |
| Chat calls a real model directly | Phase 7a is client-only and scripted. Phase 7b posts to `app/api/animation-testing/chat/route.ts`, so the key stays on the server. |
| Bring-your-own key and model picker | Out of scope. A user key would pass through our server, which the "never expose keys" rule argues against. |
| No persistence | The session (variants, target, active state) is saved to `animation-testing:session:v1` after mount, with try/catch and a type-guarded parse. |
| Unstated layout | Shared `Button`, `Tabs`, `Switch` and `Badge`, semantic tokens, a centered column, 44px tap targets, Reset and Randomize in the inspector. |
| Phases as stopping points | Each phase is still testable locally. Phases 1–6 plus 7a ship as the first PR (one commit with lint, typecheck, build, check script and thumbnails). Phase 7b ships as a second PR. |

## Core architecture: one animation spec

Unchanged from the original: each variant is a plain, Motion-shaped object, so rendering, export and agent tools all read and write the same structure.

```ts
type Ease = "easeOut" | "easeInOut" | "easeIn" | "linear" | [number, number, number, number];

type Transition =
  | { type: "tween"; duration: number; ease: Ease }
  | { type: "spring"; visualDuration: number; bounce: number }
  | { type: "spring"; stiffness: number; damping: number; mass: number };

type StateName = "enter" | "exit" | "hover" | "tap" | "scroll";
type StateSpec = { values: Record<string, number>; transition?: Transition };
type AnimationSpec = Partial<Record<StateName, StateSpec>>;

type Variant = {
  spec: AnimationSpec;
  /** The other transition shape, kept when switching between tween and spring so the values survive. Never exported. */
  stash: Partial<Record<StateName, Transition>>;
};
```

Ease names use Motion's camelCase (`easeOut`), so export needs no mapping.

**Parameter registry** (`registry.ts`): each row has `id`, `label`, `path` (for example `enter.values.y`), `min`, `max`, `step`, `unit` and `kind: "number" | "ease"`. The inspector is generated from it.

**One row, one path.** Every numeric row maps to exactly one path. The one composite control, Ease, is a `kind: "ease"` row that owns `<state>.transition`: choosing Spring swaps the transition shape and stashes the old one. This answers "do some rows combine several paths": only Ease does, and it's a separate row kind.

**Path helpers** (`paths.ts`): `getAt(spec, path)` and `setAt(spec, path, value)` return `number | undefined` and a new spec, with no mutation. Ghost ticks, last values and diff badges all use `getAt`.

## File Structure

```text
app/prototypes/animation-testing/
  page.tsx                  thin: renders <AnimationTesting />
  metadata.json
  HOW_IT_WORKS.md
  types.ts                  Ease, Transition, StateName, StateSpec, AnimationSpec, Variant,
                            VariantId ("A" | "B"), ChatTarget ("A" | "B" | "both"), Session
  config.ts                 STORAGE_KEY, DEFAULT_SPEC, speed steps, gesture constants
  registry.ts               parameter rows (label, path, min, max, step, unit, kind)
  paths.ts                  getAt / setAt / rowsFor(spec): pure
  transition.ts             toSpring / toTween / toPhysics / toSimple (stash aware), scaleTransition(speed)
  randomize.ts              seeded random values within registry ranges (mulberry32, as in design-training)
  exportJsx.ts              Variant → JSX string (initial, animate, exit, whileHover, whileTap, transition)
  reducer.ts                Session + Action → Session: duplicate, keep, setValue, beginGesture,
                            endGesture, flip, setEase, toggleAdvanced, addState, removeState, reset, randomize
  storage.ts                loadSession / saveSession; try/catch; type-guarded parse
  chat/
    scripted.ts             7a: prompt → Action[] for a fixed set of prompts
    tools.ts                7b: tool schemas and a defensive tool-call → Action[] parser
  useAnimationTesting.ts    useReducer + storage after mount + playback state
  usePlayback.ts            replay key, tap sequence, scrub MotionValue, speed
  styles.ts                 shared token-based class strings
  AnimationTesting.tsx      layout
  Stage.tsx                 one or two StageCells
  StageCell.tsx             a variant's label and NotificationCard in motion.div
  NotificationCard.tsx      the hardcoded subject (tokens only)
  PlaybackBar.tsx           state Tabs, Play / scrub slider, speed
  Inspector.tsx             edit-target Tabs (A/B), rows, + Add interaction, Advanced Switch, Reset, Randomize
  ParamRow.tsx              native range input, ghost tick, value badge, Flip
  EaseRow.tsx               ease select including Spring
  CompareBar.tsx            Duplicate as B / Keep A / Keep B
  ExportPanel.tsx           JSX preview and Copy
  Chat.tsx                  composer, A/B/Both target pill, message list
app/api/animation-testing/chat/route.ts    7b only
scripts/animation-testing-check.ts
public/thumbnails/animation-testing-{light,dark}.png
```

The engine files (`types`, `config`, `registry`, `paths`, `transition`, `randomize`, `exportJsx`, `reducer`, `storage`, `chat/*`) import nothing from React or Next, so the check script can import them directly.

## Phases

### Phase 1: Spec, registry, reducer, inspector (one variant, no AI)
- Types, `DEFAULT_SPEC` (NotificationCard enters from `y: 24, opacity: 0`), registry, `paths.ts`, reducer.
- Inspector rows are generated from the registry for the active state.
- The NotificationCard is wrapped in `motion.div`.
- **Done when:** dragging a slider changes the animation the next time it plays, and the check script passes for paths and the reducer.

### Phase 2: Stage and playback
- Enter and Exit replay by bumping a `key` inside `AnimatePresence`.
- Tap animates to the tap values and back.
- Hover and Scroll scrub a `useMotionValue(0..1)` that `useTransform` maps between rest and target. They ignore the transition, because scrubbing is positional.
- Speed: 0.25×, 0.5×, 1× and 2× through `scaleTransition`.
- Nothing plays automatically on load. The stage shows the settled frame, which also keeps thumbnail captures stable.
- **Done when:** every state can be previewed from the playback bar.

### Phase 3: Compare mode
- Duplicate as B deep-copies A (`structuredClone`). Keep A or Keep B collapses back to a single variant.
- The edit target (Tabs: A / B) chooses which variant the inspector writes to. The selected StageCell shows a token-based ring, so you can always tell which one you're editing (Phase 8 watches for this).
- The ghost tick and value badge ("A 24px") come from `getAt(other.spec, row.path)`. When the other variant lacks the path, the row shows a Badge with the other variant's ease type instead.
- Play runs both cells at once. They sit side by side at every width, including 375px, so the sticky stage stays short.
- **Done when:** a full compare session works without chat.

### Phase 4: Last value and flip
- `beginGesture` records the value at gesture start and `endGesture` commits it as `last`. Flip swaps the current and last values.
- Keyboard: the first arrow keydown begins a gesture, and keyup or blur ends it. Held-key repeats stay inside the same gesture.
- **Done when:** flip works the same with the mouse, touch and keyboard.

### Phase 5: Spring in Ease, and Advanced
- Choosing Spring in Ease swaps the transition shape. The previous shape goes into `stash`, so switching back restores it (this answers the tween-memory question).
- The Advanced `Switch` swaps between visual duration + bounce and stiffness / damping / mass. The conversion is approximate, documented in `transition.ts` and covered by the check script.

### Phase 6: Export
- `exportJsx(variant)` produces a `<motion.div …>` snippet for the kept variant (or the edit target during compare). It omits `stash`.
- Copy to clipboard is wrapped in try/catch, and the result is announced in an `aria-live` status line.

### Phase 7a: Scripted chat (first PR)
- A handful of fixed prompts ("make it springy", "add a hover state", "remove exit") map to reducer actions in `chat/scripted.ts`. Other prompts get "I can change structure, not numbers. Try …".
- The composer's target pill (Tabs: A / B / Both; only A when no B exists) is passed to every action.

### Phase 7b: Real model (second PR)
- `POST /api/animation-testing/chat` with `{ message, target, spec summary }`. The key comes from a server env var and is never sent to the client.
- Tools: `set_transition_type`, `add_state` and `remove_state`, each with a required `target: "A" | "B" | "both"`. There's no number-setting tool, so "the user owns the numbers" is enforced by code.
- The route validates the body (400), wraps the upstream call with a timeout (502/504), and returns only parsed actions. `chat/tools.ts` drops tool calls with unknown names, states or targets instead of trusting them.
- Use the current Claude model ID and tool-use format, checked against the `claude-api` skill when implementing.
- Without a configured key, the route returns 503 and the UI falls back to scripted mode with a note.

### Phase 8: Test it
- Ask 3–5 design engineers to tune an animation until it "feels right."
- Watch whether they duplicate, whether they use flip, and whether they lose track of which variant they're editing.

## Integrity check (`scripts/animation-testing-check.ts`)

It asserts:
1. Every registry path resolves on `DEFAULT_SPEC` or on the spec after `addState`, and every row has `min < max` with a default value in range.
2. `setAt` never mutates its input, and `getAt(setAt(s, p, v), p) === v`.
3. Duplicate → edit B leaves A unchanged. Keep A / Keep B leave one variant behind.
4. Tween → spring → tween restores the original tween through `stash`. Simple ↔ Advanced round-trips within tolerance.
5. `scaleTransition` at 1× is the identity, and 0.5× doubles a tween's duration.
6. A seeded `randomize` is deterministic and stays within each row's range.
7. `exportJsx` output contains every present state's prop and never contains `stash`.
8. `parseSession` drops junk. The 7b tool parser rejects unknown tools, states and targets, and has no way to set a number.

## UI

**Revised after the first build:** the page is now a full-height tool shell.
- **Canvas:** on the left.
- **Chat:** a collapsible drawer under the canvas, like VS Code's panel.
- **Right panel:** fixed width and scrolls independently, like Figma's. Export is its last section, with a format, Copy code and Download; the code isn't shown.
- **Mobile:** the same pieces stacked. The open drawer takes the panel's space.

This replaces the centered column and sticky stage described below.

- **Layout:** one centered `max-w-2xl` column on mobile, widening at `lg:` (as `goldfish-tester` does with `lg:max-w-6xl`) so the inspector sits beside the stage. Order: playback bar and compare bar above the stage, inspector beside it, export and chat below.
- **Mobile (375px):** the stage is `sticky` at the top so the animation stays visible while the inspector scrolls underneath. There is no bottom sheet in v1.
- **Inspector:** a Reset button (back to `DEFAULT_SPEC`, single variant) and Randomize (this panel's Surprise Me: random values within registry ranges for the edit target only).
- **Controls:** native `<input type="range">` with a 44px hit area and a visible label. Ghost ticks and badges come from tokens. No decorative icons.
- **Styling:** semantic tokens only. The NotificationCard uses `bg-card`, `border-border` and `text-foreground`.
- **Motion:**
  - The interface itself uses restrained ease-out reveals.
  - The subject's springs are content, not decoration: they're whatever the user configured.
  - Under `prefers-reduced-motion`, chrome animations are instant and nothing autoplays. The stage still plays when you press Play, because watching the animation is the point of the tool, and a one-line note says so.
  - Check in the browser that playback actually runs.

## Persistence

- Key: `animation-testing:session:v1`. Value: `{ variants, editTarget, activeState, advanced }`.
- Load in an effect after mount. Until then, server and client both render `DEFAULT_SPEC`.
- Save on change. A blocked save keeps working for the visit and says so once.

## Delivery Workflow

1. Branch from `main` as `animation-testing`. The current `design-training` branch is not used.
2. Build phases 1–6 and 7a in order. Keep the check script passing from Phase 1 on.
3. Write `metadata.json`: title "Animation Testing", `tags: ["motion", "animation", "design-tools", "comparison"]`, `createdAt`, `updatedAt` as an ISO timestamp, `hidden: false`, `public: false`. Update `updatedAt` on every edit.
4. Write `HOW_IT_WORKS.md` with What It Does, ASCII Architecture, Frontend/API, AI Usage, Key Dependencies, Component Tree, Error Handling and File Structure.
5. Run `npm run lint`, `npm run typecheck`, `npm run build` and `npx tsx scripts/animation-testing-check.ts`.
6. Run `npm run thumbs -- animation-testing` and inspect both PNGs.
7. Commit everything in one commit, push, open a PR, and end with the preview link. Phase 7b follows as its own PR with the same steps.

## Component import and Live mode (added after the first build)

- **Sources:** A user brings in a component three ways, chosen by the user.
  - **HTML & CSS:** pasted markup.
  - **React:** pasted TSX/JSX.
  - **Storybook:** a story link.
- **HTML and React:**
  - They render in a srcdoc iframe with `sandbox="allow-scripts"` only, so they get an opaque origin. A CSP blocks network requests.
  - A prebuilt runtime runs inside the frame: React, Motion, Sucrase and Tailwind's compiler, built from `frame/host.tsx` into `public/runtime/motion-frame.js` and committed.
  - The animation and the interaction happen inside the frame, so a pasted React component keeps its own state.
- **Storybook:**
  - The story is a cross-origin iframe. The animation runs on a wrapper with a gesture overlay.
  - Links to this app's origin are refused.
- **Live mode:** renders the component with `liveProps()`, the same Motion props the export prints.
  - Hover and press work for real.
  - Hide and Show play Exit and Enter.
  - Scroll is scroll-linked inside the cell.

## Out of scope

- Import from GitHub or Figma, and npm packages in pasted React beyond `react` and `motion/react`.
- Sandboxing user code. When it comes, use an iframe or Sandpack, never the main page.
- Accounts and a backend. Persistence is localStorage only.
- Bring-your-own key and the model picker.
- A create button or create API, a public `/p/` route and OG assets (those come only if the prototype is made public).

## Decisions to confirm

- **Name:** Animation Testing, slug `animation-testing`.
- **Width:** widening at `lg:` like goldfish-tester, rather than a strict `max-w-2xl`, because a stage beside an inspector doesn't fit in 672px.
- **Reduced motion:** the stage plays only on an explicit Play, with a note, rather than being disabled.
- **Chat:** scripted in the first PR, with the real model in a follow-up PR.
