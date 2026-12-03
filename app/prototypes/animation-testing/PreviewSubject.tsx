"use client";

// Preview mode: each property is a MotionValue. Play animates them with the variant's own (speed-scaled) transition;
// scrubbing sets them from the shared progress value. Used by the page (sample, Storybook) and inside the sandbox frame
// (HTML, React), so styles here are inline layout only: the frame doesn't have the page's classes.

import { animate, motion, useMotionValue, type AnimationPlaybackControls, type MotionValue } from "motion/react";
import { useCallback, useEffect, useMemo, useRef, type ReactNode } from "react";
import { EXIT_HOLD_MS, REST, SCRUBBED } from "./config";
import { endpoints, mixPose, type Pose } from "./pose";
import { scaleTransition } from "./transition";
import { VALUE_KEYS, type StateName, type Transition, type ValueKey, type Variant } from "./types";

const MotionDiv = motion.create("div");

export type PlayToken = { state: StateName; n: number };

type Props = {
  variant: Variant;
  state: StateName;
  token: PlayToken;
  speed: number;
  progress: MotionValue<number>;
  children: ReactNode;
};

export function PreviewSubject({ variant, state, token, speed, progress, children }: Props) {
  const opacity = useMotionValue(REST.opacity);
  const x = useMotionValue(REST.x);
  const y = useMotionValue(REST.y);
  const scale = useMotionValue(REST.scale);
  const rotate = useMotionValue(REST.rotate);
  const values = useMemo<Record<ValueKey, MotionValue<number>>>(() => ({ opacity, x, y, scale, rotate }), [opacity, x, y, scale, rotate]);
  const running = useRef<AnimationPlaybackControls[]>([]);
  const sequence = useRef(0);
  const played = useRef(token.n);
  const stateSpec = variant.spec[state];

  const stop = useCallback(() => {
    sequence.current += 1;
    running.current.forEach((c) => c.stop());
    running.current = [];
  }, []);

  const jump = useCallback((pose: Pose) => {
    for (const key of VALUE_KEYS) values[key].jump(pose[key]);
  }, [values]);

  const animateTo = useCallback((pose: Pose, transition: Transition) => {
    running.current = VALUE_KEYS.map((key) => animate(values[key], pose[key], transition));
    return Promise.all(running.current.map((c) => c.finished));
  }, [values]);

  // Resting pose, or the scrubbed pose for Hover and Scroll.
  useEffect(() => {
    stop();
    if (!stateSpec || !SCRUBBED[state]) { jump(REST); return; }
    const { from, to } = endpoints(state, stateSpec.values);
    const apply = (p: number) => jump(mixPose(from, to, p));
    apply(progress.get());
    return progress.on("change", apply);
  }, [state, stateSpec, progress, jump, stop]);

  // Play when the token is bumped. Edits re-run this effect but don't replay; only a new token does.
  useEffect(() => {
    if (token.n === played.current) return;
    played.current = token.n;
    const s = variant.spec[token.state];
    stop();
    if (!s || SCRUBBED[token.state]) return;
    const seq = sequence.current;
    const transition = scaleTransition(s.transition, speed);
    const { from, to } = endpoints(token.state, s.values);
    jump(from);
    void (async () => {
      await animateTo(to, transition);
      if (sequence.current !== seq) return;
      if (token.state === "tap") await animateTo(from, transition);
      if (token.state === "exit") {
        await new Promise((resolve) => window.setTimeout(resolve, EXIT_HOLD_MS / speed));
        if (sequence.current === seq) jump(REST);
      }
    })();
  }, [token, variant, speed, stop, jump, animateTo]);

  useEffect(() => stop, [stop]);

  return <MotionDiv style={{ opacity, x, y, scale, rotate, display: "inline-block", maxWidth: "100%" }}>{children}</MotionDiv>;
}
