"use client";

// One variant on the stage. Each animatable property is a MotionValue; playing animates them with the variant's
// own (speed-scaled) transition, and scrubbing sets them directly from the shared progress value.

import { animate, motion, useMotionValue, type AnimationPlaybackControls, type MotionValue } from "motion/react";
import { useCallback, useEffect, useMemo, useRef } from "react";
import { cn } from "@/lib/utils";
import { EASE_LABELS, EXIT_HOLD_MS, REST, SCRUBBED, STATE_LABELS } from "./config";
import { NotificationCard } from "./NotificationCard";
import { endpoints, mixPose, type Pose } from "./pose";
import { easeChoice, scaleTransition } from "./transition";
import { focusRing } from "./styles";
import { VALUE_KEYS, type StateName, type Transition, type ValueKey, type Variant, type VariantId } from "./types";
import type { PlayToken } from "./usePlayback";

const MotionDiv = motion.create("div");

type Props = {
  id: VariantId;
  variant: Variant;
  state: StateName;
  token: PlayToken;
  speed: number;
  progress: MotionValue<number>;
  compare: boolean;
  selected: boolean;
  onSelect: () => void;
};

export function StageCell({ id, variant, state, token, speed, progress, compare, selected, onSelect }: Props) {
  const opacity = useMotionValue(REST.opacity);
  const x = useMotionValue(REST.x);
  const y = useMotionValue(REST.y);
  const scale = useMotionValue(REST.scale);
  const rotate = useMotionValue(REST.rotate);
  const values = useMemo<Record<ValueKey, MotionValue<number>>>(() => ({ opacity, x, y, scale, rotate }), [opacity, x, y, scale, rotate]);
  const running = useRef<AnimationPlaybackControls[]>([]);
  const sequence = useRef(0);
  const played = useRef(0);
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

  const summary = stateSpec ? summarize(stateSpec.transition, state) : `No ${STATE_LABELS[state].toLowerCase()}`;
  const body = (
    <>
      <span className="absolute left-3 top-2 text-xs font-medium text-muted-foreground">
        {compare ? `${id} · ` : ""}{summary}
      </span>
      <MotionDiv style={{ opacity, x, y, scale, rotate }} className="flex w-full justify-center">
        <NotificationCard />
      </MotionDiv>
    </>
  );
  const box = "relative flex h-36 w-full items-center justify-center overflow-hidden rounded-xl border bg-background px-3 pt-5 sm:h-44 lg:h-[min(18rem,30dvh)]";

  if (!compare) return <div className={cn(box, "border-border")}>{body}</div>;
  return (
    <button
      type="button"
      aria-pressed={selected}
      aria-label={`Variant ${id}${selected ? ", editing" : ", select to edit"}`}
      onClick={onSelect}
      className={cn(box, focusRing, "cursor-pointer transition-colors duration-150 ease-out", selected ? "border-primary ring-2 ring-primary" : "border-border hover:border-muted-foreground")}
    >
      {body}
    </button>
  );
}

function summarize(t: Transition, state: StateName): string {
  const ease = EASE_LABELS[easeChoice(t)];
  if (SCRUBBED[state]) return `${STATE_LABELS[state]} · scrub`;
  if (t.type === "tween") return `${ease} · ${t.duration}s`;
  return "visualDuration" in t ? `${ease} · ${t.visualDuration}s` : `${ease} · physics`;
}
