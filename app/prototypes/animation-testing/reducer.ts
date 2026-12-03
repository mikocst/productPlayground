// Session + Action → Session. Pure; every user and chat action goes through here.

import { defaultVariant, STATE_DEFAULTS } from "./config";
import { getAt, setAt } from "./paths";
import { randomizeVariant } from "./randomize";
import { rangeFor, snap } from "./registry";
import { SAMPLE_SOURCE, type ComponentSource } from "./source";
import { setAdvanced, setEase } from "./transition";
import { STATE_NAMES, type ChatTarget, type EaseChoice, type ParamPath, type Session, type StateName, type Variant, type VariantId } from "./types";

export type Action =
  | { type: "load"; session: Session }
  | { type: "reset" }
  | { type: "setSource"; source: ComponentSource }
  | { type: "setEditTarget"; target: VariantId }
  | { type: "setActiveState"; state: StateName }
  | { type: "beginGesture"; path: ParamPath }
  | { type: "setValue"; path: ParamPath; value: number }
  | { type: "endGesture" }
  | { type: "flip"; path: ParamPath }
  | { type: "setEase"; state: StateName; ease: EaseChoice; target: ChatTarget }
  | { type: "setAdvanced"; state: StateName; advanced: boolean }
  | { type: "addState"; state: StateName; target: ChatTarget }
  | { type: "removeState"; state: StateName; target: ChatTarget }
  | { type: "duplicate" }
  | { type: "keep"; id: VariantId }
  | { type: "randomize"; seed: number };

export function initialSession(): Session {
  return { source: SAMPLE_SOURCE, variants: { A: defaultVariant(), B: null }, editTarget: "A", activeState: "enter", last: {}, gesture: null };
}

export const lastKey = (id: VariantId, path: ParamPath) => `${id}:${path}`;

export function variantOf(session: Session, id: VariantId): Variant | null {
  return id === "A" ? session.variants.A : session.variants.B;
}

/** The variants a target names that exist. "both" with no B is just A. */
export function resolveTargets(session: Session, target: ChatTarget): VariantId[] {
  if (target === "both") return session.variants.B ? ["A", "B"] : ["A"];
  return variantOf(session, target) ? [target] : [];
}

/** States present in either variant, in canonical order. */
export function presentStates(session: Session): StateName[] {
  const { A, B } = session.variants;
  return STATE_NAMES.filter((s) => A.spec[s] || B?.spec[s]);
}

function withVariant(session: Session, id: VariantId, variant: Variant): Session {
  return { ...session, variants: { ...session.variants, [id]: variant } };
}

function update(session: Session, targets: VariantId[], fn: (v: Variant) => Variant): Session {
  let next = session;
  for (const id of targets) {
    const v = variantOf(next, id);
    if (v) next = withVariant(next, id, fn(v));
  }
  return next;
}

function setValue(session: Session, id: VariantId, path: ParamPath, value: number): Session {
  const v = variantOf(session, id);
  const range = rangeFor(path);
  if (!v || !range || !Number.isFinite(value)) return session;
  return withVariant(session, id, { ...v, spec: setAt(v.spec, path, snap(value, range)) });
}

/** Keeps the active state pointing at something that exists after a structural change. */
function settleActive(session: Session): Session {
  const present = presentStates(session);
  return present.includes(session.activeState) ? session : { ...session, activeState: present[0] ?? "enter" };
}

export function reducer(session: Session, action: Action): Session {
  switch (action.type) {
    case "load":
      return action.session;

    case "reset":
      // Back to the default animation; the component you brought in stays.
      return { ...initialSession(), source: session.source };

    case "setSource":
      return { ...session, source: action.source };

    case "setEditTarget":
      return variantOf(session, action.target) ? { ...session, editTarget: action.target, gesture: null } : session;

    case "setActiveState":
      return { ...session, activeState: action.state, gesture: null };

    case "beginGesture": {
      const v = variantOf(session, session.editTarget);
      const start = v && getAt(v.spec, action.path);
      if (start === undefined || start === null) return session;
      return { ...session, gesture: { target: session.editTarget, path: action.path, start } };
    }

    case "setValue":
      return setValue(session, session.editTarget, action.path, action.value);

    case "endGesture": {
      const g = session.gesture;
      if (!g) return session;
      const v = variantOf(session, g.target);
      const now = v && getAt(v.spec, g.path);
      const changed = now !== undefined && now !== null && now !== g.start;
      return { ...session, gesture: null, last: changed ? { ...session.last, [lastKey(g.target, g.path)]: g.start } : session.last };
    }

    case "flip": {
      const id = session.editTarget;
      const v = variantOf(session, id);
      const key = lastKey(id, action.path);
      const previous = session.last[key];
      const current = v && getAt(v.spec, action.path);
      if (previous === undefined || current === undefined || current === null) return session;
      const next = setValue(session, id, action.path, previous);
      return { ...next, last: { ...next.last, [key]: current } };
    }

    case "setEase":
      return update(session, resolveTargets(session, action.target), (v) => setEase(v, action.state, action.ease));

    case "setAdvanced":
      return update(session, [session.editTarget], (v) => setAdvanced(v, action.state, action.advanced));

    case "addState": {
      const next = update(session, resolveTargets(session, action.target), (v) =>
        v.spec[action.state] ? v : { ...v, spec: { ...v.spec, [action.state]: structuredClone(STATE_DEFAULTS[action.state]) } });
      return next === session ? session : { ...next, activeState: action.state };
    }

    case "removeState": {
      const targets = resolveTargets(session, action.target);
      const next = update(session, targets, (v) => {
        const remaining = STATE_NAMES.filter((s) => s !== action.state && v.spec[s]);
        if (!v.spec[action.state] || remaining.length === 0) return v;
        const spec = { ...v.spec };
        const stash = { ...v.stash };
        delete spec[action.state];
        delete stash[action.state];
        return { spec, stash };
      });
      const last = Object.fromEntries(Object.entries(next.last).filter(([key]) => {
        const [id, path] = key.split(":");
        return !(targets.some((t) => t === id) && path.startsWith(`${action.state}.`));
      }));
      return settleActive({ ...next, last });
    }

    case "duplicate":
      if (session.variants.B) return session;
      return { ...session, variants: { A: session.variants.A, B: structuredClone(session.variants.A) }, editTarget: "B", gesture: null };

    case "keep": {
      const kept = variantOf(session, action.id);
      if (!kept || !session.variants.B) return session;
      const last = Object.fromEntries(Object.entries(session.last)
        .filter(([key]) => key.startsWith(`${action.id}:`))
        .map(([key, value]) => [`A:${key.slice(2)}`, value]));
      return settleActive({ ...session, variants: { A: kept, B: null }, editTarget: "A", last, gesture: null });
    }

    case "randomize":
      return update(session, [session.editTarget], (v) => randomizeVariant(v, action.seed));
  }
}
