// Transition shapes: switching tween ↔ spring (with the stash), simple ↔ physics springs, and playback speed.
// The simple → physics mapping is Motion's own for bounce ≥ 0 (motion-dom spring generator):
//   stiffness = (2π / (1.2 × visualDuration))²,  damping = 2 × max(1 − bounce, 0.05) × √stiffness,  mass = 1.
// physicsToSimple inverts it. It's exact for mass 1 and bounce ≤ 0.9; an overdamped spring maps to bounce 0.

import { clamp, TRANSITION_RANGES } from "./registry";
import type { EaseChoice, EaseName, PhysicsSpring, SimpleSpring, StateName, Transition, TweenTransition, Variant } from "./types";

const round = (n: number, places = 3) => Number(n.toFixed(places));
const inRange = (key: keyof typeof TRANSITION_RANGES, n: number) => clamp(n, TRANSITION_RANGES[key].min, TRANSITION_RANGES[key].max);

export const isTween = (t: Transition): t is TweenTransition => t.type === "tween";
export const isPhysics = (t: Transition): t is PhysicsSpring => t.type === "spring" && "stiffness" in t;
export const isSimpleSpring = (t: Transition): t is SimpleSpring => t.type === "spring" && "visualDuration" in t;

export function easeChoice(t: Transition): EaseChoice {
  return isTween(t) ? t.ease : "spring";
}

export function simpleToPhysics(s: SimpleSpring): PhysicsSpring {
  const root = (2 * Math.PI) / (1.2 * s.visualDuration);
  const stiffness = root * root;
  const damping = 2 * Math.max(1 - s.bounce, 0.05) * Math.sqrt(stiffness);
  return { type: "spring", stiffness: round(inRange("stiffness", stiffness)), damping: round(inRange("damping", damping)), mass: 1 };
}

export function physicsToSimple(p: PhysicsSpring): SimpleSpring {
  const omega = Math.sqrt(p.stiffness / p.mass);
  const visualDuration = (2 * Math.PI) / (1.2 * omega);
  const dampingRatio = p.damping / (2 * Math.sqrt(p.stiffness * p.mass));
  return { type: "spring", visualDuration: round(inRange("visualDuration", visualDuration)), bounce: round(inRange("bounce", 1 - dampingRatio)) };
}

function toSimple(s: Transition): SimpleSpring | null {
  if (isSimpleSpring(s)) return s;
  if (isPhysics(s)) return physicsToSimple(s);
  return null;
}

function tweenToSpring(t: TweenTransition): SimpleSpring {
  return { type: "spring", visualDuration: round(inRange("visualDuration", t.duration)), bounce: 0.2 };
}

function springToTween(s: Transition, ease: EaseName): TweenTransition {
  const simple = toSimple(s);
  return { type: "tween", duration: round(inRange("duration", simple ? simple.visualDuration : 0.3)), ease };
}

/** Chooses a curve or Spring for one state. The shape being left goes into the stash, and a stashed shape comes back. */
export function setEase(variant: Variant, state: StateName, choice: EaseChoice): Variant {
  const current = variant.spec[state];
  if (!current) return variant;
  const t = current.transition;
  const stashed = variant.stash[state];
  let next: Transition;
  let stash: Transition | undefined = stashed;

  if (choice === "spring") {
    if (!isTween(t)) return variant;
    next = stashed && !isTween(stashed) ? stashed : tweenToSpring(t);
    stash = t;
  } else if (isTween(t)) {
    if (t.ease === choice) return variant;
    next = { ...t, ease: choice };
  } else {
    next = stashed && isTween(stashed) ? { ...stashed, ease: choice } : springToTween(t, choice);
    stash = t;
  }

  return {
    spec: { ...variant.spec, [state]: { ...current, transition: next } },
    stash: { ...variant.stash, [state]: stash },
  };
}

/** Advanced on: stiffness / damping / mass. Off: visual duration + bounce. Tweens are left alone. */
export function setAdvanced(variant: Variant, state: StateName, advanced: boolean): Variant {
  const current = variant.spec[state];
  if (!current) return variant;
  const t = current.transition;
  let next: Transition | null = null;
  if (advanced && isSimpleSpring(t)) next = simpleToPhysics(t);
  if (!advanced && isPhysics(t)) next = physicsToSimple(t);
  if (!next) return variant;
  return { ...variant, spec: { ...variant.spec, [state]: { ...current, transition: next } } };
}

/**
 * Playback speed as a transform of the spec, so it needs no Motion API. Time scales by 1 / speed:
 * tween and visual durations divide by speed; a physics spring keeps its shape with stiffness × speed² and damping × speed.
 */
export function scaleTransition(t: Transition, speed: number): Transition {
  if (speed === 1) return t;
  if (isTween(t)) return { ...t, duration: t.duration / speed };
  if (isSimpleSpring(t)) return { ...t, visualDuration: t.visualDuration / speed };
  return { ...t, stiffness: t.stiffness * speed * speed, damping: t.damping * speed };
}
