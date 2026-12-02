"use client";

// One-of-two choice on native radios (arrow keys move between them). The active pill slides with a shared
// layoutId at 0.3s easeInOut, the library's convention for selection markers.

import { motion, useReducedMotion } from "motion/react";
import { useId } from "react";
import { cn } from "@/lib/utils";
import { MODE_LABELS } from "./config";
import { label } from "./styles";
import { CHALLENGE_MODES, type ChallengeMode } from "./types";

const MotionSpan = motion.create("span");

export function ModeToggle({ value, onChange }: { value: ChallengeMode; onChange: (mode: ChallengeMode) => void }) {
  const id = useId();
  const reduced = useReducedMotion() ?? false;
  return (
    <fieldset>
      <legend className={label}>Mode</legend>
      <div className="mt-1.5 grid grid-cols-2 gap-1 rounded-lg border border-border bg-muted p-1">
        {CHALLENGE_MODES.map((mode) => {
          const on = mode === value;
          return (
            <label key={mode} className="group relative flex min-h-11 cursor-pointer items-center justify-center">
              <input
                type="radio"
                name={`${id}-mode`}
                value={mode}
                checked={on}
                onChange={() => onChange(mode)}
                className="peer sr-only"
              />
              {on && (
                <MotionSpan
                  layoutId={`${id}-pill`}
                  transition={reduced ? { duration: 0 } : { ease: "easeInOut", duration: 0.3 }}
                  className="absolute inset-0 rounded-md bg-primary"
                />
              )}
              <span className="pointer-events-none absolute inset-0 rounded-md peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-foreground" />
              <span className={cn("relative text-sm transition-colors duration-150 ease-out", on ? "font-medium text-white" : "text-muted-foreground group-hover:text-foreground")}>
                {MODE_LABELS[mode]}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
