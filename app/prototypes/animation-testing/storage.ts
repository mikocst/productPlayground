// The session in localStorage. Call only after mount; every access is guarded and the parse trusts nothing.

import { STATE_KEYS, STORAGE_KEY } from "./config";
import { isParamPath } from "./paths";
import { clamp, TRANSITION_RANGES, VALUE_RANGES } from "./registry";
import { parseSource, SAMPLE_SOURCE } from "./source";
import { EASE_NAMES, STATE_NAMES, type AnimValues, type AnimationSpec, type Session, type StateName, type Transition, type Variant, type VariantId } from "./types";

type Rec = Record<string, unknown>;

function isRecord(value: unknown): value is Rec {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function num(value: unknown, range: { min: number; max: number }): number | null {
  return typeof value === "number" && Number.isFinite(value) ? clamp(value, range.min, range.max) : null;
}

function parseTransition(raw: unknown): Transition | null {
  if (!isRecord(raw)) return null;
  const r = TRANSITION_RANGES;
  if (raw.type === "tween") {
    const duration = num(raw.duration, r.duration);
    const ease = EASE_NAMES.find((e) => e === raw.ease);
    return duration !== null && ease ? { type: "tween", duration, ease } : null;
  }
  if (raw.type !== "spring") return null;
  const visualDuration = num(raw.visualDuration, r.visualDuration);
  const bounce = num(raw.bounce, r.bounce);
  if (visualDuration !== null && bounce !== null) return { type: "spring", visualDuration, bounce };
  const stiffness = num(raw.stiffness, r.stiffness);
  const damping = num(raw.damping, r.damping);
  const mass = num(raw.mass, r.mass);
  return stiffness !== null && damping !== null && mass !== null ? { type: "spring", stiffness, damping, mass } : null;
}

function parseValues(state: StateName, raw: unknown): AnimValues | null {
  if (!isRecord(raw)) return null;
  const values: AnimValues = {};
  for (const key of STATE_KEYS[state]) {
    const n = num(raw[key], VALUE_RANGES[key]);
    if (n === null) return null;
    values[key] = n;
  }
  return values;
}

export function parseVariant(raw: unknown): Variant | null {
  if (!isRecord(raw) || !isRecord(raw.spec)) return null;
  const spec: AnimationSpec = {};
  const stash: Variant["stash"] = {};
  const rawStash = isRecord(raw.stash) ? raw.stash : {};
  for (const state of STATE_NAMES) {
    const s = raw.spec[state];
    if (!isRecord(s)) continue;
    const values = parseValues(state, s.values);
    const transition = parseTransition(s.transition);
    if (!values || !transition) continue;
    spec[state] = { values, transition };
    const stashed = parseTransition(rawStash[state]);
    if (stashed) stash[state] = stashed;
  }
  return Object.keys(spec).length ? { spec, stash } : null;
}

export function parseSession(raw: unknown, ownOrigin: string): Session | null {
  if (!isRecord(raw) || !isRecord(raw.variants)) return null;
  const A = parseVariant(raw.variants.A);
  if (!A) return null;
  const B = raw.variants.B === null ? null : parseVariant(raw.variants.B);
  const editTarget: VariantId = raw.editTarget === "B" && B ? "B" : "A";
  const present = STATE_NAMES.filter((s) => A.spec[s] || B?.spec[s]);
  const activeState = present.find((s) => s === raw.activeState) ?? present[0];
  const last: Record<string, number> = {};
  if (isRecord(raw.last)) {
    for (const [key, value] of Object.entries(raw.last)) {
      const [id, path] = [key.slice(0, 1), key.slice(2)];
      const valid = key[1] === ":" && (id === "A" || (id === "B" && B)) && isParamPath(path);
      if (valid && typeof value === "number" && Number.isFinite(value)) last[key] = value;
    }
  }
  const source = parseSource(raw.source, ownOrigin) ?? SAMPLE_SOURCE;
  return { source, variants: { A, B }, editTarget, activeState, last, gesture: null };
}

export function loadSession(): Session | null {
  try {
    const text = localStorage.getItem(STORAGE_KEY);
    return text ? parseSession(JSON.parse(text), window.location.origin) : null;
  } catch {
    return null;
  }
}

/** Returns false when storage is full or blocked; the session still works for this visit. */
export function saveSession(session: Session): boolean {
  const { source, variants, editTarget, activeState, last } = session;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ source, variants, editTarget, activeState, last }));
    return true;
  } catch {
    return false;
  }
}
