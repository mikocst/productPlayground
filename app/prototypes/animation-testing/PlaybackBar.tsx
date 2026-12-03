"use client";

// Preview: choose a state, then Play it (Enter, Exit, Tap) or scrub it (Hover, Scroll).
// Live: the component responds for real; Hide and Show play Exit and Enter. Speed applies to both.
// The state picker stays in both modes because it also chooses what the inspector edits.

import { useId } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { SCRUBBED, SPEEDS, STATE_LABELS, type Speed } from "./config";
import { presentStates } from "./reducer";
import { Segmented } from "./Segmented";
import { dense, focusRing } from "./styles";
import type { StateName } from "./types";
import type { AnimationTesting } from "./useAnimationTesting";

const SPEED_OPTIONS = SPEEDS.map((s) => ({ value: String(s), label: `${s}×` }));

function liveHint(states: readonly StateName[]): string {
  const has = (s: StateName) => states.includes(s);
  const gestures = [has("hover") && "hover", has("tap") && "press"].filter(Boolean).join(" and ");
  const parts = [
    gestures && `${gestures.charAt(0).toUpperCase()}${gestures.slice(1)} the component.`,
    (has("enter") || has("exit")) && "Hide and Show play Exit and Enter.",
    has("scroll") && "Scroll inside the cell.",
  ].filter(Boolean);
  return parts.length ? parts.join(" ") : "Add a state to interact with.";
}

export function PlaybackBar({ t }: { t: AnimationTesting }) {
  const scrubId = useId();
  const state = t.session.activeState;
  const present = presentStates(t.session);
  const states = present.map((s) => ({ value: s, label: STATE_LABELS[s] }));
  const { mode, scrub, setScrub, play, speed, setSpeed, shown, setShown } = t.playback;
  const live = mode === "live";

  return (
    <div className="space-y-2">
      <div className="overflow-x-auto">
        <Segmented legend={live ? "State to edit" : "Preview state"} hideLegend value={state} options={states} onChange={t.setActiveState} className="min-w-max sm:min-w-0" />
      </div>
      <div className="flex items-center gap-2">
        {live ? (
          <Button onClick={() => setShown(!shown)} className={cn(focusRing, dense, "flex-1")}>{shown ? "Hide" : "Show"}</Button>
        ) : SCRUBBED[state] ? (
          <div className="flex min-h-11 flex-1 items-center gap-3 rounded-lg border border-border bg-background px-3 lg:min-h-8">
            <label htmlFor={scrubId} className="text-sm text-muted-foreground">Scrub</label>
            <input
              id={scrubId}
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={scrub}
              onChange={(e) => setScrub(Number(e.target.value))}
              className={cn("h-11 w-full cursor-pointer accent-primary lg:h-8", focusRing)}
            />
          </div>
        ) : (
          <Button onClick={() => play(state)} className={cn(focusRing, dense, "flex-1")}>Play {STATE_LABELS[state]}</Button>
        )}
        <Segmented
          legend="Speed"
          hideLegend
          value={String(speed)}
          options={SPEED_OPTIONS}
          onChange={(v) => {
            const next = SPEEDS.find((s) => String(s) === v);
            if (next !== undefined) setSpeed(next satisfies Speed);
          }}
          className="shrink-0"
        />
      </div>
      {live && <p className="text-xs text-muted-foreground">{liveHint(present)}</p>}
      {!live && t.reduced && <p className="text-xs text-muted-foreground">Reduced motion is on, so animations only play when you press Play.</p>}
    </div>
  );
}
