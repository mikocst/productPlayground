import type { AnimValues, EaseChoice, StateName, StateSpec, ValueKey, Variant } from "./types";

export const STORAGE_KEY = "animation-testing:session:v1";

/** The resting pose every state animates from or to. */
export const REST: Required<AnimValues> = { opacity: 1, x: 0, y: 0, scale: 1, rotate: 0 };

/** Which properties each state can change, in inspector order. */
export const STATE_KEYS: Record<StateName, readonly ValueKey[]> = {
  enter: ["opacity", "y", "x", "scale", "rotate"],
  exit: ["opacity", "y", "x", "scale", "rotate"],
  hover: ["y", "scale", "rotate"],
  tap: ["scale", "y"],
  scroll: ["opacity", "y", "scale"],
};

export const STATE_LABELS: Record<StateName, string> = { enter: "Enter", exit: "Exit", hover: "Hover", tap: "Tap", scroll: "Scroll" };

/** Enter, Exit and Tap play over time; Hover and Scroll are scrubbed. */
export const SCRUBBED: Record<StateName, boolean> = { enter: false, exit: false, hover: true, tap: false, scroll: true };

export const EASE_LABELS: Record<EaseChoice, string> = {
  easeOut: "Ease out",
  easeInOut: "Ease in-out",
  easeIn: "Ease in",
  linear: "Linear",
  spring: "Spring",
};

/** A new state's starting point, used by + Add interaction and by Reset. */
export const STATE_DEFAULTS: Record<StateName, StateSpec> = {
  enter: { values: { opacity: 0, y: 24, x: 0, scale: 0.96, rotate: 0 }, transition: { type: "tween", duration: 0.3, ease: "easeOut" } },
  exit: { values: { opacity: 0, y: -8, x: 0, scale: 1, rotate: 0 }, transition: { type: "tween", duration: 0.2, ease: "easeIn" } },
  hover: { values: { y: -4, scale: 1.02, rotate: 0 }, transition: { type: "tween", duration: 0.15, ease: "easeOut" } },
  tap: { values: { scale: 0.97, y: 0 }, transition: { type: "spring", visualDuration: 0.2, bounce: 0.3 } },
  scroll: { values: { opacity: 0, y: 40, scale: 1 }, transition: { type: "tween", duration: 0.5, ease: "easeOut" } },
};

export const DEFAULT_STATES: readonly StateName[] = ["enter", "exit", "tap"];

export function defaultVariant(): Variant {
  const spec: Variant["spec"] = {};
  for (const state of DEFAULT_STATES) spec[state] = structuredClone(STATE_DEFAULTS[state]);
  return { spec, stash: {} };
}

export const SPEEDS = [0.25, 0.5, 1, 2] as const;
export type Speed = (typeof SPEEDS)[number];
export const DEFAULT_SPEED: Speed = 1;

/** How long the card stays exited before it snaps back to rest. */
export const EXIT_HOLD_MS = 500;
