// Read and write a spec by path. Pure: setAt returns a new spec and never mutates its input.

import { STATE_NAMES, TRANSITION_KEYS, VALUE_KEYS, type AnimationSpec, type ParamPath, type StateName, type TransitionKey, type ValueKey } from "./types";

export type ParsedPath =
  | { state: StateName; group: "values"; key: ValueKey }
  | { state: StateName; group: "transition"; key: TransitionKey };

const isState = (v: string): v is StateName => STATE_NAMES.some((s) => s === v);
const isValueKey = (v: string): v is ValueKey => VALUE_KEYS.some((k) => k === v);
const isTransitionKey = (v: string): v is TransitionKey => TRANSITION_KEYS.some((k) => k === v);

export function parsePath(path: string): ParsedPath | null {
  const [state, group, key, ...rest] = path.split(".");
  if (rest.length || !state || !key || !isState(state)) return null;
  if (group === "values" && isValueKey(key)) return { state, group, key };
  if (group === "transition" && isTransitionKey(key)) return { state, group, key };
  return null;
}

export function isParamPath(path: string): path is ParamPath {
  return parsePath(path) !== null;
}

function readKey(record: object, key: string): number | undefined {
  const value: unknown = Object.entries(record).find(([k]) => k === key)?.[1];
  return typeof value === "number" ? value : undefined;
}

export function getAt(spec: AnimationSpec, path: ParamPath): number | undefined {
  const p = parsePath(path);
  const state = p && spec[p.state];
  if (!p || !state) return undefined;
  return readKey(p.group === "values" ? state.values : state.transition, p.key);
}

/** Sets a value that already exists at the path. A path that doesn't resolve returns the spec unchanged. */
export function setAt(spec: AnimationSpec, path: ParamPath, value: number): AnimationSpec {
  const p = parsePath(path);
  const state = p && spec[p.state];
  if (!p || !state || getAt(spec, path) === undefined) return spec;
  const next = p.group === "values"
    ? { ...state, values: { ...state.values, [p.key]: value } }
    : { ...state, transition: { ...state.transition, [p.key]: value } };
  return { ...spec, [p.state]: next };
}
