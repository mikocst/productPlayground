// Engine checks for the Animation Testing prototype.
// Usage: npx tsx scripts/animation-testing-check.ts   (exits 1 on any failure)

import { respond } from "../app/prototypes/animation-testing/chat/scripted";
import { defaultVariant, STATE_DEFAULTS } from "../app/prototypes/animation-testing/config";
import { exportJsx } from "../app/prototypes/animation-testing/exportJsx";
import { getAt, setAt } from "../app/prototypes/animation-testing/paths";
import { randomizeVariant } from "../app/prototypes/animation-testing/randomize";
import { initialSession, lastKey, reducer, type Action } from "../app/prototypes/animation-testing/reducer";
import { rangeFor, rowsForState } from "../app/prototypes/animation-testing/registry";
import { parseSession } from "../app/prototypes/animation-testing/storage";
import { liveProps } from "../app/prototypes/animation-testing/liveProps";
import { parseProps, parseSource, SAMPLE_SOURCE, storyFrameUrl } from "../app/prototypes/animation-testing/source";
import { FRAME_TAG, frameDocument, isFromFrame, isToFrame } from "../app/prototypes/animation-testing/frame/protocol";
import fs from "node:fs";
import { bundleFrameRuntime, FRAME_OUTPUT } from "./animation-frame-bundle";
import { isPhysics, isSimpleSpring, physicsToSimple, scaleTransition, setAdvanced, setEase, simpleToPhysics } from "../app/prototypes/animation-testing/transition";
import { STATE_NAMES, type Session, type SimpleSpring, type TweenTransition } from "../app/prototypes/animation-testing/types";

const ORIGIN = "https://playground.example";
const failures: string[] = [];
const fail = (message: string) => failures.push(message);
const close = (a: number, b: number, tolerance: number) => Math.abs(a - b) <= tolerance;
const run = (actions: Action[], from: Session = initialSession()) => actions.reduce(reducer, from);

// 1: registry rows resolve on every state's defaults, have sane ranges, and defaults are in range
for (const state of STATE_NAMES) {
  const spec = { [state]: STATE_DEFAULTS[state] };
  for (const row of rowsForState(state)) {
    if (!(row.min < row.max) || row.step <= 0) fail(`bad range for ${row.path}`);
    if (row.group !== "values") continue;
    const value = getAt(spec, row.path);
    if (value === undefined) fail(`value row ${row.path} doesn't resolve on defaults`);
    else if (value < row.min || value > row.max) fail(`default ${row.path} = ${value} out of range`);
  }
  const t = STATE_DEFAULTS[state].transition;
  for (const row of rowsForState(state).filter((r) => r.group === "transition")) {
    const value = getAt(spec, row.path);
    if (value !== undefined && (value < row.min || value > row.max)) fail(`default ${row.path} out of range (${t.type})`);
  }
}

// 2: setAt is pure and round-trips
{
  const v = defaultVariant();
  const before = JSON.stringify(v.spec);
  const next = setAt(v.spec, "enter.values.y", 40);
  if (JSON.stringify(v.spec) !== before) fail("setAt mutated its input");
  if (getAt(next, "enter.values.y") !== 40) fail("setAt/getAt round trip failed");
  if (setAt(v.spec, "hover.values.y", 3) !== v.spec) fail("setAt on a missing state should return the spec unchanged");
}

// 3: duplicate, edit B, keep
{
  const s = run([{ type: "duplicate" }, { type: "setValue", path: "enter.values.y", value: 50 }]);
  if (s.editTarget !== "B") fail("duplicate should target B");
  if (getAt(s.variants.A.spec, "enter.values.y") !== 24) fail("editing B changed A");
  if (s.variants.B && getAt(s.variants.B.spec, "enter.values.y") !== 50) fail("editing B didn't change B");
  const keptB = reducer(s, { type: "keep", id: "B" });
  if (keptB.variants.B !== null || getAt(keptB.variants.A.spec, "enter.values.y") !== 50) fail("Keep B should leave B's values as the single variant");
  const keptA = reducer(s, { type: "keep", id: "A" });
  if (keptA.variants.B !== null || getAt(keptA.variants.A.spec, "enter.values.y") !== 24) fail("Keep A should drop B");
}

// 3b: gestures record last values and flip swaps them
{
  const s = run([
    { type: "beginGesture", path: "enter.values.y" },
    { type: "setValue", path: "enter.values.y", value: 30 },
    { type: "setValue", path: "enter.values.y", value: 36 },
    { type: "endGesture" },
  ]);
  if (s.last[lastKey("A", "enter.values.y")] !== 24) fail("gesture should record the value at its start");
  const flipped = reducer(s, { type: "flip", path: "enter.values.y" });
  if (getAt(flipped.variants.A.spec, "enter.values.y") !== 24 || flipped.last[lastKey("A", "enter.values.y")] !== 36) fail("flip should swap current and last");
  const noop = run([{ type: "beginGesture", path: "enter.values.x" }, { type: "endGesture" }]);
  if (lastKey("A", "enter.values.x") in noop.last) fail("a gesture with no change shouldn't record a last value");
}

// 4: tween → spring → tween restores through the stash; simple ↔ physics round-trips
{
  let v = defaultVariant();
  v = { ...v, spec: setAt(v.spec, "enter.transition.duration", 0.45) };
  const original = v.spec.enter?.transition as TweenTransition;
  v = setEase(v, "enter", "spring");
  if (!v.spec.enter || !isSimpleSpring(v.spec.enter.transition)) fail("Spring should give a simple spring");
  v = { ...v, spec: setAt(setAt(v.spec, "enter.transition.bounce", 0.4), "enter.transition.visualDuration", 0.3) };
  v = setEase(v, "enter", "easeOut");
  const back = v.spec.enter?.transition;
  if (!back || back.type !== "tween" || back.duration !== original.duration) fail("tween wasn't restored from the stash");
  v = setEase(v, "enter", "spring");
  if (getAt(v.spec, "enter.transition.bounce") !== 0.4) fail("spring wasn't restored from the stash");
  if (exportJsx(v).includes("0.45")) fail("export leaked a stashed value");

  for (const visualDuration of [0.15, 0.2, 0.35, 0.6, 1]) {
    for (const bounce of [0, 0.2, 0.5, 0.8]) {
      const s: SimpleSpring = { type: "spring", visualDuration, bounce };
      const p = simpleToPhysics(s);
      if (p.stiffness >= 1500) continue; // clamped at the slider's max; not expected to round-trip
      const r = physicsToSimple(p);
      if (!close(r.visualDuration, visualDuration, 0.005) || !close(r.bounce, bounce, 0.005)) {
        fail(`simple ↔ physics drift at vd ${visualDuration}, bounce ${bounce}: got ${r.visualDuration}, ${r.bounce}`);
      }
    }
  }
  const adv = setAdvanced(defaultVariant(), "tap", true);
  if (!adv.spec.tap || !isPhysics(adv.spec.tap.transition)) fail("Advanced should give a physics spring");
}

// 5: speed
{
  const tween: TweenTransition = { type: "tween", duration: 0.3, ease: "easeOut" };
  if (scaleTransition(tween, 1) !== tween) fail("1× should be the identity");
  const half = scaleTransition(tween, 0.5);
  if (half.type !== "tween" || !close(half.duration, 0.6, 1e-9)) fail("0.5× should double a tween's duration");
  const p = scaleTransition({ type: "spring", stiffness: 400, damping: 20, mass: 1 }, 2);
  if (!isPhysics(p) || p.stiffness !== 1600 || p.damping !== 40) fail("2× physics spring should scale stiffness × 4, damping × 2");
}

// 6: randomize is deterministic and in range
{
  const v = { ...defaultVariant(), spec: { ...defaultVariant().spec, hover: STATE_DEFAULTS.hover, scroll: STATE_DEFAULTS.scroll } };
  for (let seed = 1; seed <= 200; seed++) {
    const a = randomizeVariant(v, seed);
    if (JSON.stringify(a) !== JSON.stringify(randomizeVariant(v, seed))) fail(`randomize not deterministic at seed ${seed}`);
    for (const state of STATE_NAMES) {
      for (const row of rowsForState(state)) {
        const value = getAt(a.spec, row.path);
        if (value !== undefined && (value < row.min || value > row.max)) fail(`randomize put ${row.path} out of range: ${value}`);
      }
    }
  }
}

// 7: export covers every present state and never the stash
{
  const s = run([{ type: "addState", state: "hover", target: "A" }, { type: "addState", state: "scroll", target: "A" }]);
  const jsx = exportJsx(s.variants.A);
  for (const needle of ["initial=", "animate=", "exit=", "whileHover=", "whileTap=", "useScroll", "stash"]) {
    const want = needle !== "stash";
    if (jsx.includes(needle) !== want) fail(`export ${want ? "is missing" : "contains"} ${needle}`);
  }
}

// 8: storage parser keeps good sessions and drops junk; chat never sets numbers
{
  const s = run([{ type: "duplicate" }, { type: "beginGesture", path: "tap.values.scale" }, { type: "setValue", path: "tap.values.scale", value: 0.9 }, { type: "endGesture" }]);
  const round = parseSession(JSON.parse(JSON.stringify({ ...s, gesture: null })), ORIGIN);
  if (!round || JSON.stringify(round) !== JSON.stringify({ ...s, gesture: null })) fail("a saved session should parse back unchanged");
  for (const junk of [null, 1, "x", [], {}, { variants: {} }, { variants: { A: { spec: {} } } }, { variants: { A: { spec: { enter: { values: {}, transition: {} } } } } }]) {
    if (parseSession(junk, ORIGIN) !== null) fail(`parseSession accepted junk: ${JSON.stringify(junk)}`);
  }
  const clamped = parseSession({ variants: { A: { spec: { tap: { values: { scale: 99, y: 0 }, transition: { type: "tween", duration: 0.2, ease: "easeOut" } } } }, B: null }, last: { "A:bad.path": 1, "B:tap.values.y": 2 } }, ORIGIN);
  if (!clamped || getAt(clamped.variants.A.spec, "tap.values.scale") !== rangeFor("tap.values.scale")?.max) fail("out-of-range values should clamp");
  if (clamped && Object.keys(clamped.last).length) fail("bad last keys should be dropped");

  const prompts = ["Make it springy", "make tap 200ms faster", "add a hover state", "remove exit", "set y to 40", "hello", "make exit linear"];
  for (const text of prompts) {
    for (const a of respond(text, { activeState: "enter", target: "both", hasB: true }).actions) {
      if (a.type === "setValue" || a.type === "flip" || a.type === "randomize") fail(`chat produced a number action for "${text}"`);
    }
  }
  if (respond("make it springy", { activeState: "tap", target: "A", hasB: false }).actions[0]?.type !== "setEase") fail("chat should map springy to setEase");
  if (respond("add a hover state", { activeState: "tap", target: "A", hasB: false }).actions[0]?.type !== "addState") fail("chat should add a state");
}

// 9: component sources: Storybook links, props, stored sources
{
  const ok = (input: string, want: string) => {
    const r = storyFrameUrl(input, ORIGIN);
    if (!("url" in r) || r.url !== want) fail(`storyFrameUrl(${input}) gave ${JSON.stringify(r)}, wanted ${want}`);
  };
  const bad = (input: string) => { if ("url" in storyFrameUrl(input, ORIGIN)) fail(`storyFrameUrl accepted ${input}`); };
  ok("https://ds.example.com/?path=/story/button--primary", "https://ds.example.com/iframe.html?id=button--primary&viewMode=story");
  ok("https://ds.example.com/storybook/?path=/story/forms-input--default&args=", "https://ds.example.com/storybook/iframe.html?id=forms-input--default&viewMode=story");
  ok("https://ds.example.com/iframe.html?id=card--base&viewMode=docs", "https://ds.example.com/iframe.html?id=card--base&viewMode=story");
  ok("http://localhost:6006/?path=/story/button--primary", "http://localhost:6006/iframe.html?id=button--primary&viewMode=story");
  bad("http://ds.example.com/?path=/story/button--primary");   // http off localhost
  bad("javascript:alert(1)");
  bad(`${ORIGIN}/?path=/story/x--y`);                          // this app's own origin
  bad("https://ds.example.com/?path=/docs/button--docs");      // docs page, not a story
  bad("not a url");

  if ("error" in parseProps('{"label":"Hi"}')) fail("parseProps rejected an object");
  for (const junk of ["[1]", "1", "{oops"]) if (!("error" in parseProps(junk))) fail(`parseProps accepted ${junk}`);

  const story = parseSource({ kind: "storybook", url: "https://ds.example.com/?path=/story/a--b", width: 99999, height: 10 }, ORIGIN);
  if (!story || story.kind !== "storybook" || story.width !== 1600 || story.height !== 40 || !story.url.endsWith("iframe.html?id=a--b&viewMode=story")) fail(`stored storybook source not normalized: ${JSON.stringify(story)}`);
  if (parseSource({ kind: "storybook", url: `${ORIGIN}/iframe.html?id=a`, width: 100, height: 100 }, ORIGIN) !== null) fail("stored same-origin story accepted");
  if (parseSource({ kind: "html", html: "x".repeat(70_000), css: "" }, ORIGIN) !== null) fail("oversized stored html accepted");
  const sess = parseSession({ source: { kind: "react", code: 1 }, variants: { A: initialSession().variants.A, B: null } }, ORIGIN);
  if (!sess || sess.source !== SAMPLE_SOURCE) fail("a bad stored source should fall back to the sample");
  if (reducer(run([{ type: "setSource", source: { kind: "html", html: "<b>x</b>", css: "" } }]), { type: "reset" }).source.kind !== "html") fail("Reset should keep the component");
}

// 10: Live renders exactly what Export prints
{
  const s = run([{ type: "addState", state: "hover", target: "A" }, { type: "duplicate" }, { type: "setEase", state: "tap", ease: "spring", target: "B" }]);
  for (const v of [s.variants.A, s.variants.B]) {
    if (!v) continue;
    const live = liveProps(v);
    const jsx = exportJsx(v);
    for (const prop of ["initial", "animate", "exit", "whileHover", "whileTap"] as const) {
      const target = live[prop];
      if (!target) continue;
      for (const [k, value] of Object.entries(target)) {
        if (typeof value === "number" && !jsx.includes(`${k}: ${Number(value.toFixed(3))}`)) fail(`export is missing ${prop}.${k} = ${value}`);
      }
    }
  }
  const slow = liveProps(s.variants.A, 0.5).animate?.transition;
  if (!slow || slow.type !== "tween" || slow.duration !== 0.6) fail("Live should apply playback speed to transitions");
}

// 11: frame protocol and document
{
  if (!isFromFrame({ tag: FRAME_TAG, type: "error", message: "x" }) || isFromFrame({ tag: "other", type: "ready" }) || isFromFrame({ tag: FRAME_TAG, type: "error" })) fail("isFromFrame guard is wrong");
  if (isToFrame({ tag: FRAME_TAG, type: "source" }) || !isToFrame({ tag: FRAME_TAG, type: "view", view: {} })) fail("isToFrame guard is wrong");
  const doc = frameDocument("var a='</script>';", true);
  if (doc.includes("'</script>'")) fail("frameDocument must escape </script in the runtime");
  if (!doc.includes("default-src 'none'") || doc.includes("connect-src")) fail("frame CSP should fall back to default-src 'none' for network requests");
}

// 12: the committed frame runtime matches its sources
async function runtimeCheck() {
  const fresh = await bundleFrameRuntime();
  const committed = fs.existsSync(FRAME_OUTPUT) ? fs.readFileSync(FRAME_OUTPUT, "utf8") : "";
  if (fresh !== committed) fail("public/runtime/motion-frame.js is stale: run npx tsx scripts/build-animation-frame.ts");
}

async function finish() {
  await runtimeCheck();
if (failures.length) {
  console.error(`animation-testing-check: ${failures.length} failure(s)`);
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}
console.log("animation-testing-check: all checks passed");
}

finish().catch((error) => { console.error(error); process.exit(1); });
