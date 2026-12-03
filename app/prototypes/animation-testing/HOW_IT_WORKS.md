# Animation Testing

## What It Does
A tuning tool for one animated component: the built-in sample, your own HTML & CSS, a React component you paste in, or a story from your design system's Storybook. You start with one variant, tweak it, and optionally duplicate it as **B** to compare two versions side by side, then keep the one that feels right.

**Layout.** The page is laid out like a design tool, not a document page. It fills the viewport and the page itself never scrolls.
- **Desktop (lg+):** a header (title, Preview / Live, Duplicate as B or Keep A / Keep B), the canvas on the left with a collapsible chat drawer under it (like VS Code's panel), and a fixed-width right panel (like Figma's) that scrolls on its own.
- **Mobile:** the canvas sits on top, the panel fills the rest and scrolls, and the chat drawer's bar is at the bottom. An open drawer takes the panel's space, like a bottom sheet. The title becomes screen-reader-only so the Preview / Live switch fits.
- **Control size:** controls are 44px on mobile and tighten to 32px rows from `lg` up.

**Component** (top of the right panel, **Change** opens a dialog):
- **Sample:** the built-in notification card.
- **HTML & CSS:** paste markup and optional CSS.
  - Tailwind classes work: the sandbox compiles Tailwind for the classes you use.
  - Scripts don't run.
- **React:** paste a TSX/JSX module that default-exports a component.
  - Optional props as JSON, and optional CSS.
  - You can import `react` and `motion/react`. Tailwind classes work.
  - The component keeps its own state and behavior.
- **Storybook:** paste a story link, either the manager URL `…/?path=/story/…` or `iframe.html?id=…`, and set its size.
  - The link must be https, or http for a local Storybook on localhost.
  - The story is scaled down to fit the cell, never up.
- **Shared and kept:** A and B always use the same component. It's saved with the session, and Reset keeps it.

**Preview and Live** (header switch):
- **Preview:** pick a state, then Play it (Enter, Exit, Tap) or scrub it (Hover, Scroll). Releasing a slider replays the state, except under reduced motion.
- **Live:** the component is rendered with the real Motion props the export prints, so you interact with it directly.
  - Hover and press it.
  - **Hide** and **Show** unmount and remount it, playing Exit and Enter.
  - With a Scroll state, the cell becomes a scroll container.
  - A pasted React component stays interactive: its own clicks and state work.
  - A Storybook story's hover and press drive the animation rather than the story.
- **Speed:** 0.25×–2×, applied in both modes.

**Inspector (right panel):** one shared inspector, built from the parameter registry. It writes to the variant being edited. Sections: Component, Variant, the state's values, Transition, Interactions, Export.
- **Rows:** the state's values (opacity, x, y, scale, rotate, depending on the state), then **Ease** and that transition's parameters.
- **Ease** includes Spring. Switching between a curve and Spring keeps the other shape's values, so switching back restores them.
- **Advanced physics** (springs only) swaps visual duration + bounce for stiffness / damping / mass, using Motion's own conversion.
- **+ Hover / + Scroll** etc. add a state; **Remove** deletes one (a variant always keeps at least one).
- **Randomize** (this panel's Surprise me) draws plausible values and eases for the edited variant. **Reset** returns to the default single variant and keeps the component.

**Comparing and Flip:**
- **Comparing:** when B exists, each row shows the other variant's value as a ghost tick and a badge ("A 0.96×"). If the other variant doesn't have the parameter at all, the badge shows the other variant's ease instead. Select a variant with its label chip in the cell.
- **Last value and Flip:** a gesture runs from pointerdown to pointerup, or from the first arrow key press to key release or blur. When it ends with a change, the starting value is recorded, and the row's Flip button swaps the current and last values.

**Output and chat:**
- **Export (last panel section):** choose a format, then **Copy code** or **Download**. The code isn't shown on the page.
  - **Component (.tsx):** a whole component.
  - **Element only:** the `<motion.div>` plus any hooks it needs.
- **Chat drawer (scripted):** messages are kept while the drawer is closed, and Esc closes it.
  - A few prompt shapes change *structure only*: Spring or a curve, and adding or removing states. Requests about numbers get a pointer to the inspector.
  - With B present, an **Apply to** pill (A / B / Both) sets the target.

## ASCII Architecture
```text
 registry.ts ──▶ Inspector ──▶ ParamRow / EaseRow            chat/scripted.ts (prompt → Action[])
                     │ actions                                     │
                     ▼                                             ▼
          reducer.ts  Session { source, variants, … } + Action → Session              (pure)
           ├─ paths.ts · transition.ts · randomize.ts · source.ts (validation, Storybook URL rules)
                     │
 useAnimationTesting ◀──▶ localStorage "animation-testing:session:v1"   (after mount, guarded, re-validated)
   └─ usePlayback: mode (preview|live), play token, speed, scrub MotionValue, shown
                     │
 Stage ─▶ StageCell (A, B) ─ by source:
   sample, storybook ──▶ PreviewSubject | LiveSubject  (this page; Storybook in a cross-origin iframe + overlay)
   html, react ───────▶ FrameView ── srcdoc iframe, sandbox="allow-scripts", CSP: no network ──┐
                                      postMessage { source } { view }  ◀── { ready | rendered | error }
                                                                                            │
   frame runtime  public/runtime/motion-frame.js  (scripts/build-animation-frame.ts) ◀──────┘
     frame/host.tsx: Sucrase (TSX → JS, require = react | motion/react only) + Tailwind compile
                     → the same PreviewSubject | LiveSubject

 liveProps(variant) ──▶ LiveSubject (props)  and  exportJsx (printed)  → Live is what you export
 pose.ts endpoints ──▶ PreviewSubject (play/scrub) and liveProps
```

- **One spec:** the spec is Motion-shaped (`{ enter: { values, transition } … }`).
- **Endpoints:** `pose.ts` defines what each state animates between. Enter goes values → rest; Exit, Hover and Tap go rest → values; Scroll goes values → rest as progress goes 0 → 1.
- **One set of Live props:** `liveProps.ts` turns a variant into Motion props (`initial`, `animate`, `exit`, `whileHover`, `whileTap`, plus a scroll mapping). Live mode renders them and the exporter prints them.

## Frontend/API
- `/prototypes/animation-testing`: a single client page. It's a full-height tool shell rather than the default centered `max-w-2xl` column, by request.
- `/runtime/motion-frame.js`: the sandbox runtime, a static file in `public/`. The page fetches it on first use (same origin) and inlines it into each frame's `srcdoc`.
- No API routes. A real model (Phase 7b in the plan) will go behind `app/api/animation-testing/chat`.
- Server and client both render the default session; the stored session loads after mount. The reduced-motion note and the frame's color scheme are only read after hydration.

**Sandbox security:**
- **HTML and React frames:** `sandbox="allow-scripts"` with no `allow-same-origin`, so they get an opaque origin. They can't reach this page's DOM, cookies or localStorage.
- **Frame CSP:** `default-src 'none'`, which blocks fetch and XHR from script. It allows inline/eval scripts, plus https styles, fonts and images.
- **Messages:** both sides accept messages only from the expected window (the frame's `contentWindow`, or `window.parent`) and carry a protocol tag.
- **Storybook links:** must be cross-origin. Links to this app's origin are refused both when entered and when loaded from storage, because a same-origin page with `allow-scripts allow-same-origin` could escape its sandbox.

## AI Usage
None yet. Chat is scripted (`chat/scripted.ts`) and maps prompts to the reducer actions a real agent would get as tools. No action sets a number, so "the user owns the numbers" is enforced in code, not by prompting.

## Key Dependencies
- `motion`:
  - Preview: `animate()` on per-cell MotionValues, and `useMotionValue` for scrubbing.
  - Live: real `initial`/`animate`/`exit`/`whileHover`/`whileTap` with `AnimatePresence`, and `useScroll`/`useTransform`.
  - Interface: shared-layout pills (0.3s easeInOut), plus 0.2s easeOut reveals for the chat drawer and the component dialog. All are instant under reduced motion.
- `sucrase` (dev, bundled into the frame runtime): compiles pasted TSX/JSX in the browser.
- `tailwindcss` (bundled into the frame runtime): `compile()` for the classes the pasted code uses.
- `esbuild` (dev): builds the frame runtime.
- `next-themes`: the frame's color scheme follows the page theme.
- Shared `components/ui`: Button, Switch, Badge, Tabs (component dialog), plus `cn` and theme tokens.
- `lucide-react`: select chevrons and the chat drawer chevron.

## Component Tree
```text
page.tsx
└─ AnimationTesting (useAnimationTesting → usePlayback)
   ├─ header ─ Segmented (Preview | Live) · CompareBar (Duplicate as B | Keep A · Keep B)
   ├─ canvas ─ Stage ─ StageCell (A) [StageCell (B)]   label chip selects the variant in compare
   │            ├─ sample:    PreviewSubject | LiveSubject ─ NotificationCard
   │            ├─ storybook: PreviewSubject | LiveSubject ─ StorybookEmbed (iframe + overlay)
   │            └─ html/react: FrameView ─ iframe ⟶ frame/host ─ PreviewSubject | LiveSubject ─ user component
   │          PlaybackBar ─ Segmented (state) · Play | Scrub | Hide/Show · Segmented (speed) · hint
   ├─ ChatDrawer   bar (aria-expanded) · log (aria-live) · suggestions · Segmented (Apply to) · input · Send
   └─ aside ─ Inspector                  own scroll
              ├─ Component    description · Change → ComponentDialog (<dialog>, Tabs: Sample · HTML & CSS · React · Storybook; top pinned, body height eases downward between tabs)
              ├─ Variant      Segmented (A/B) · Randomize · Reset
              ├─ <State>      Remove · ParamRow*
              ├─ Transition   EaseRow · Switch (Advanced) · ParamRow*
              ├─ Interactions + state buttons
              └─ ExportSection  format select · Copy code · Download · status line (aria-live)
```

## Error Handling
- **localStorage:** every access is wrapped in try/catch. A blocked save keeps the session for the visit and says so once.
- **Stored session:** parsed with type guards.
  - Values are clamped to their ranges, and transitions must match one of the three shapes.
  - Unknown states, bad last-value keys and a B-target without B are dropped. A session with no valid A is ignored.
  - The stored source is re-validated: oversized fields are rejected, and the Storybook URL is re-checked and its size clamped. A bad source falls back to the sample.
- **Component dialog:** validates before applying.
  - Empty fields, the 60,000-character limit per field, and props that aren't a JSON object.
  - Storybook links that aren't https (outside localhost), aren't a single story, or point at this app.
- **Sandbox errors:** compile errors, disallowed imports (named in the message), CSS errors and render errors are sent back from the frame and shown on the cell ("Couldn't render: …"). A failure to fetch the runtime shows a reload hint.
- **Storybook:** a host that blocks embedding leaves the cell blank, and the dialog says so.
- **Export:** clipboard and download failures are reported in the status line.
- **Reducer:** ignores actions that don't apply: paths that don't resolve, a B target with no B, removing a variant's last state, or non-finite values.

**Engine check:** `npx tsx scripts/animation-testing-check.ts` asserts:
- **Registry and paths:** every row resolves on its state's defaults and has a sane range; `setAt` is pure and round-trips.
- **Compare and gestures:** duplicate / edit B / Keep work; gestures record last values and Flip swaps them.
- **Transitions:** the tween ↔ spring stash restores values, simple ↔ physics round-trips, speed scaling is correct, and Randomize is deterministic and in range.
- **Export and Live:** the export covers every state and never the stash, and every number Live renders appears in the export.
- **Storage and chat:** the parser drops junk and clamps values; scripted chat never emits a number-setting action.
- **Sources:** Storybook URL rules (manager and iframe links, localhost http, and refusal of same-origin, docs pages and non-URLs), props parsing, stored-source validation and fallback, and Reset keeping the component.
- **Frame:** protocol guards, `</script` escaping, and a CSP with no network access from script.
- **Runtime freshness:** `public/runtime/motion-frame.js` matches a fresh build of its sources.

## Known gaps
- `globals.css` sets an unlayered `font: inherit` on form controls, which overrides Tailwind's font-size utilities. This prototype uses `text-xs!` (important) on its controls. A global fix (moving that rule into `@layer base`) would change every prototype.
- Ease offers named curves only. The type has no cubic-bezier editor.
- The scroll export drives properties through `style`. If Enter animates the same property, the two conflict in the exported code.
- Physics springs that are overdamped (bounce below 0) map to bounce 0 when Advanced is turned off.
- Pasted React can import only `react` and `motion/react`. Multi-file components and other packages need inlining.
- Tailwind `dark:` classes in pasted code follow the OS setting (Tailwind's default media strategy), not the page's theme toggle.
- A Storybook story can't be interacted with in Live (the overlay takes hover and press), and its size is set by hand.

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
  liveProps.ts          variant → Motion props (Live and Export)
  exportJsx.ts          prints liveProps as a component or element
  source.ts             component sources, validation, Storybook URL rules, starters
  reducer.ts            actions and session reducer
  storage.ts            guarded localStorage and session parsing
  chat/scripted.ts      prompt → actions
  frame/protocol.ts     page ⇄ frame messages, guards, frame document + CSP
  frame/host.tsx        frame entry (bundled, never imported by the page)
  frame/compile.ts      Sucrase + module shim, Tailwind build
  frame/virtual.d.ts    type for the bundled Tailwind CSS text
  usePlayback.ts · useAnimationTesting.ts · useElementSize.ts
  styles.ts             shared token-based class strings
  AnimationTesting.tsx  the app shell (header, canvas, chat drawer, right panel)
  Stage.tsx · StageCell.tsx · PreviewSubject.tsx · LiveSubject.tsx · FrameView.tsx · StorybookEmbed.tsx · NotificationCard.tsx
  PlaybackBar.tsx · CompareBar.tsx · ChatDrawer.tsx · ComponentDialog.tsx
  Inspector.tsx · ParamRow.tsx · EaseRow.tsx · ExportSection.tsx · Segmented.tsx
public/runtime/motion-frame.js            generated frame runtime (committed)
scripts/animation-frame-bundle.ts         esbuild config shared by build and check
scripts/build-animation-frame.ts          writes the runtime
scripts/animation-testing-check.ts
```
Engine files (`types`, `config`, `registry`, `paths`, `pose`, `transition`, `randomize`, `liveProps`, `exportJsx`, `source`, `reducer`, `storage`, `chat/*`, `frame/protocol`) import nothing from React.
