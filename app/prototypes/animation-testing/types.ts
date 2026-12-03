// The animation spec and session types. Single source of truth; no React.
// A spec is Motion-shaped, so rendering, export and the chat tools read and write the same structure.

import type { ComponentSource } from "./source";

export const STATE_NAMES = ["enter", "exit", "hover", "tap", "scroll"] as const;
export type StateName = (typeof STATE_NAMES)[number];

export const VALUE_KEYS = ["opacity", "x", "y", "scale", "rotate"] as const;
export type ValueKey = (typeof VALUE_KEYS)[number];
export type AnimValues = Partial<Record<ValueKey, number>>;

export const EASE_NAMES = ["easeOut", "easeInOut", "easeIn", "linear"] as const;
export type EaseName = (typeof EASE_NAMES)[number];
/** What the Ease control shows: a tween curve, or Spring. */
export type EaseChoice = EaseName | "spring";

export type TweenTransition = { type: "tween"; duration: number; ease: EaseName };
export type SimpleSpring = { type: "spring"; visualDuration: number; bounce: number };
export type PhysicsSpring = { type: "spring"; stiffness: number; damping: number; mass: number };
export type SpringTransition = SimpleSpring | PhysicsSpring;
export type Transition = TweenTransition | SpringTransition;

export const TRANSITION_KEYS = ["duration", "visualDuration", "bounce", "stiffness", "damping", "mass"] as const;
export type TransitionKey = (typeof TRANSITION_KEYS)[number];

export type StateSpec = { values: AnimValues; transition: Transition };
export type AnimationSpec = Partial<Record<StateName, StateSpec>>;

export type Variant = {
  spec: AnimationSpec;
  /** The other transition shape per state, kept so switching tween ↔ spring doesn't lose values. Never exported. */
  stash: Partial<Record<StateName, Transition>>;
};

export const VARIANT_IDS = ["A", "B"] as const;
export type VariantId = (typeof VARIANT_IDS)[number];
export type ChatTarget = VariantId | "both";

/** A parameter's address in a spec, e.g. "enter.values.y" or "tap.transition.bounce". */
export type ParamPath = `${StateName}.values.${ValueKey}` | `${StateName}.transition.${TransitionKey}`;

export type Session = {
  /** What's being animated; shared by A and B so they're compared on the same component. */
  source: ComponentSource;
  variants: { A: Variant; B: Variant | null };
  editTarget: VariantId;
  activeState: StateName;
  /** The value before the last completed gesture, keyed `${VariantId}:${ParamPath}`. Flip swaps it with the current value. */
  last: Record<string, number>;
  /** The gesture in progress: where it started. Transient; never stored. */
  gesture: { target: VariantId; path: ParamPath; start: number } | null;
};
