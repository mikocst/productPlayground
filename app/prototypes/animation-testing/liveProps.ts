// Variant → real Motion props. Live mode renders with these and the exporter prints them, so what you feel in
// Live is what you ship. Pure; no React.

import { changedKeys, endpoints, type Pose } from "./pose";
import { scaleTransition } from "./transition";
import type { StateName, Transition, ValueKey, Variant } from "./types";

export type Target = Partial<Record<ValueKey, number>> & { transition?: Transition };

export type LiveProps = {
  initial?: Target;
  animate?: Target;
  exit?: Target;
  whileHover?: Target;
  whileTap?: Target;
  /** Scroll is scroll-linked rather than a prop: progress 0 → 1 maps from → to for these keys. */
  scroll?: { keys: ValueKey[]; from: Pose; to: Pose };
};

function pick(pose: Pose, keys: readonly ValueKey[], transition?: Transition): Target {
  const target: Target = {};
  for (const key of keys) target[key] = pose[key];
  if (transition) target.transition = transition;
  return target;
}

/** Speed scales every transition, as in Preview; export uses speed 1. */
export function liveProps(variant: Variant, speed = 1): LiveProps {
  const { spec } = variant;
  const props: LiveProps = {};
  const keysOf = (state: StateName) => {
    const s = spec[state];
    return s ? changedKeys(state, s.values) : [];
  };

  const enterKeys = keysOf("enter");
  if (spec.enter && enterKeys.length) {
    const { from, to } = endpoints("enter", spec.enter.values);
    props.initial = pick(from, enterKeys);
    props.animate = pick(to, enterKeys, scaleTransition(spec.enter.transition, speed));
  }
  const gestures = [["exit", "exit"], ["hover", "whileHover"], ["tap", "whileTap"]] as const;
  for (const [state, prop] of gestures) {
    const s = spec[state];
    const keys = keysOf(state);
    if (s && keys.length) props[prop] = pick(endpoints(state, s.values).to, keys, scaleTransition(s.transition, speed));
  }

  const scrollKeys = keysOf("scroll");
  if (spec.scroll && scrollKeys.length) {
    const { from, to } = endpoints("scroll", spec.scroll.values);
    props.scroll = { keys: scrollKeys, from, to };
  }
  return props;
}
