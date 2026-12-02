# Animation Testing

## What It Does
A tuning tool for one animated component (a notification card). You start with one variant, tweak it, and optionally duplicate it as **B** to compare two versions side by side, then keep the one that feels right.

**Layout.** The page is laid out like a design tool, not a document page. It fills the viewport and the page itself never scrolls.
- **Desktop (lg+):** a header bar (title, Duplicate as B / Keep A / Keep B), the canvas on the left with a collapsible chat drawer under it (like VS Code's panel), and a fixed-width right panel (like Figma's) that scrolls on its own.
- **Mobile:** the canvas sits on top, the panel fills the rest and scrolls, and the chat drawer's bar is at the bottom. An open drawer takes the panel's space, like a bottom sheet.
- **Control size:** controls are 44px on mobile and tighten to 32px rows from `lg` up.

The basic flow:
- **Stage:** one card, or A and B side by side. Each cell shows its ease and duration. In compare mode, select a card to edit it; the selected card gets a ring.
- **Playback bar:** pick a state (Enter, Exit, Tap, Hover, Scroll).
  - Enter, Exit and Tap have a **Play** button.
  - Hover and Scroll have a **Scrub** slider, because they're positional.
  - **Speed** (0.25×–2×) applies to Play.
- **Inspector (right panel):** one shared inspector, built from the parameter registry, in rule-divided sections: Variant, the state's values, Transition, Interactions, Export. It writes to the variant being edited.
  - The state's values (opacity, x, y, scale, rotate, depending on the state), then **Ease** and that transition's parameters.
  - **Ease** includes Spring. Switching between a curve and Spring keeps the other shape's values, so switching back restores them.
  - **Advanced physics** (springs only) swaps visual duration + bounce for stiffness / damping / mass, using Motion's own conversion.
  - **+ Hover / + Scroll** etc. add a state; **Remove** deletes one (a variant always keeps at least one).
  - **Randomize** (this panel's Surprise me) draws plausible values and eases for the edited variant. **Reset** returns to the default single variant.

Comparing and tuning:
- **Comparing:** when B exists, each row shows the other variant's value as a ghost tick and a badge ("A 0.96×"). If the other variant doesn't have the parameter at all (for example, spring-only settings next to a tween), the badge shows the other variant's ease instead.
- **Last value and Flip:** a gesture runs from pointerdown to pointerup, or from the first arrow key press to key release or blur. When it ends with a change, the starting value is recorded, and the row's Flip button (labelled with that value) swaps the current and last values. Releasing a slider replays the state, except under reduced motion.

Output and chat:
- **Export (last panel section):** choose a format, then **Copy code** or **Download**. The code isn't shown on the page.
  - **Component (.tsx):** a whole component.
  - **Element only:** the `<motion.div>` plus any hooks it needs.
  - Both use `initial`, `animate`, `exit`, `whileHover` and `whileTap`, plus `useScroll`/`useTransform` for Scroll.
- **Chat drawer (scripted):** click the Chat bar to open or close it (Esc closes it too); messages are kept while it's closed. A few prompt shapes change *structure only*: Spring or a curve, and adding or removing states. Requests about numbers get a pointer to the inspector. With B present, an **Apply to** pill (A / B / Both) sets the target.

## ASCII Architecture
```text
 registry.ts (rows: path, range, unit) ──▶ Inspector ──▶ ParamRow / EaseRow
                                                 │ actions
 chat/scripted.ts (prompt → Action[]) ───────────┤
                                                 ▼
                         reducer.ts   Session + Action → Session        (pure)
                          ├─ paths.ts       getAt / setAt by "state.group.key"
                          ├─ transition.ts  setEase (+stash), setAdvanced, scaleTransition(speed)
                          └─ randomize.ts   seeded (mulberry32)
                                                 │
 useAnimationTesting ◀──▶ localStorage "animation-testing:session:v1"   (after mount, guarded)
   │  └─ usePlayback: play token, speed, scrub MotionValue
   ▼
 Stage ─▶ StageCell ×1–2: MotionValues {opacity,x,y,scale,rotate}
            play:  animate(value, pose.ts endpoints, scaleTransition(t, speed))
            scrub: mixPose(from, to, progress)
 ExportPanel ◀── exportJsx(variant)   (reads spec only; stash never exported)
```

The spec is Motion-shaped (`{ enter: { values, transition } … }`), so the stage, export and chat all read and write the same structure. `pose.ts` defines what each state animates between: Enter goes values → rest; Exit, Hover and Tap go rest → values; Scroll goes values → rest as progress goes 0 → 1.

## Frontend/API
- `/prototypes/animation-testing`: a single client page. It's a full-height tool shell rather than the default centered `max-w-2xl` column, by request.
- No API routes in this version. A real model (Phase 7b in the plan) will go behind `app/api/animation-testing/chat`.
- Server and client both render the default session; the stored session loads after mount. The reduced-motion note renders only after hydration.

## AI Usage
None yet. Chat is scripted (`chat/scripted.ts`) and maps prompts to the reducer actions a real agent would get as tools. No action sets a number, so "the user owns the numbers" is enforced in code, not by prompting.

## Key Dependencies
- `motion`: `animate()` on per-cell MotionValues for playback, `useMotionValue` for scrubbing, shared-layout pills in the segmented controls (0.3s easeInOut), and the chat drawer body's 0.2s easeOut fade. All are instant under reduced motion. The subject's springs are content the user configures, not decoration.
- Shared `components/ui`: Button, Switch, Badge, plus `cn` and theme tokens.
- `lucide-react`: the select chevron.

## Component Tree
```text
page.tsx
└─ AnimationTesting (useAnimationTesting → usePlayback)
   ├─ header ─ CompareBar                Duplicate as B | Keep A · Keep B
   ├─ canvas ─ Stage ─ StageCell (A) [StageCell (B)] ─ NotificationCard
   │          PlaybackBar ─ Segmented (state) · Play | Scrub · Segmented (speed)
   ├─ ChatDrawer                          bar (aria-expanded) · log (aria-live) · suggestions · Segmented (Apply to) · input · Send
   └─ aside ─ Inspector                   own scroll
              ├─ Variant      Segmented (A/B) · Randomize · Reset
              ├─ <State>      Remove · ParamRow*
              ├─ Transition   EaseRow · Switch (Advanced) · ParamRow*
              ├─ Interactions + state buttons
              └─ ExportSection  format select · Copy code · Download · status line (aria-live)
```

## Error Handling
- Every localStorage access is wrapped in try/catch. A blocked save keeps the session for the visit and says so once.
- The stored session is parsed with type guards:
  - Values are clamped to their ranges.
  - Transitions must match one of the three shapes.
  - Unknown states, bad last-value keys and a B-target without B are dropped.
  - A session with no valid A is ignored.
- Clipboard and download failures are reported in the Export status line.
- The reducer ignores actions that don't apply: paths that don't resolve, a B target with no B, removing a variant's last state, or non-finite values.

**Engine check:** `npx tsx scripts/animation-testing-check.ts` asserts:
- every registry row resolves on its state's defaults and has a sane range
- `setAt` is pure and round-trips with `getAt`
- duplicating, editing B, and Keep A / Keep B behave as expected
- gestures record last values, and Flip swaps them
- the tween ↔ spring stash restores values, simple ↔ physics round-trips, and the stash is never exported
- speed scaling is correct
- Randomize is deterministic and stays in range
- the export covers every state
- the storage parser drops junk and clamps values
- scripted chat never emits a number-setting action

## Known gaps
- `globals.css` sets an unlayered `font: inherit` on form controls, which overrides Tailwind's font-size utilities. This prototype uses `text-xs!` (important) on its controls. A global fix (moving that rule into `@layer base`) would change every prototype.
- Ease offers named curves only. The type has no cubic-bezier editor.
- The scroll export drives properties through `style`. If Enter animates the same property, the two conflict in the exported code. The stage previews them separately.
- Physics springs that are overdamped (bounce below 0) map to bounce 0 when Advanced is turned off.

## File Structure
```text
app/prototypes/animation-testing/
  page.tsx · metadata.json · HOW_IT_WORKS.md
  types.ts              spec, transition, session types
  config.ts             storage key, rest pose, per-state keys and defaults, labels, speeds
  registry.ts           parameter rows, ranges, snap, formatting
  paths.ts              parsePath / getAt / setAt
  pose.ts               per-state endpoints, mixPose, changedKeys
  transition.ts         setEase (stash), setAdvanced, simple ↔ physics, scaleTransition
  randomize.ts          mulberry32 and randomizeVariant
  exportJsx.ts          variant → Motion component source
  reducer.ts            actions and session reducer
  storage.ts            guarded localStorage and session parsing
  chat/scripted.ts      prompt → actions
  usePlayback.ts · useAnimationTesting.ts
  styles.ts             shared token-based class strings
  AnimationTesting.tsx  the app shell (header, canvas, chat drawer, right panel)
  CompareBar.tsx · Stage.tsx · StageCell.tsx · NotificationCard.tsx · PlaybackBar.tsx · ChatDrawer.tsx
  Inspector.tsx · ParamRow.tsx · EaseRow.tsx · ExportSection.tsx · Segmented.tsx
scripts/animation-testing-check.ts
```
Engine files (`types`, `config`, `registry`, `paths`, `pose`, `transition`, `randomize`, `exportJsx`, `reducer`, `storage`, `chat/*`) import nothing from React.
