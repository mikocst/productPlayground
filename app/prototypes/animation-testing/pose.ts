// What each state animates between. Shared by the stage and the exporter so they can't disagree.
//   enter:  values → rest    exit: rest → values    hover, tap: rest → values    scroll: values → rest (as progress goes 0 → 1)

import { REST, STATE_KEYS } from "./config";
import { VALUE_KEYS, type AnimValues, type StateName, type ValueKey } from "./types";

export type Pose = Required<AnimValues>;

function fill(values: AnimValues): Pose {
  return { ...REST, ...values };
}

export function endpoints(state: StateName, values: AnimValues): { from: Pose; to: Pose } {
  const pose = fill(values);
  return state === "enter" || state === "scroll" ? { from: pose, to: { ...REST } } : { from: { ...REST }, to: pose };
}

export function mixPose(from: Pose, to: Pose, progress: number): Pose {
  const out = { ...from };
  for (const key of VALUE_KEYS) out[key] = from[key] + (to[key] - from[key]) * progress;
  return out;
}

/** The keys a state actually changes: those it owns whose value differs from rest. */
export function changedKeys(state: StateName, values: AnimValues): ValueKey[] {
  return STATE_KEYS[state].filter((key) => values[key] !== undefined && values[key] !== REST[key]);
}
