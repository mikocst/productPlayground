"use client";

// One-of-N choice on native radios (arrow keys move between them). The active pill slides with a shared
// layoutId at 0.3s easeInOut, the library's convention for selection markers; instant under reduced motion.

import { motion, useReducedMotion } from "motion/react";
import { useId } from "react";
import { cn } from "@/lib/utils";

const MotionSpan = motion.create("span");

type Option<T extends string> = { value: T; label: string };

export function Segmented<T extends string>({ legend, value, options, onChange, hideLegend = false, className }: {
  legend: string;
  value: T;
  options: readonly Option<T>[];
  onChange: (value: T) => void;
  hideLegend?: boolean;
  className?: string;
}) {
  const id = useId();
  const reduced = useReducedMotion() ?? false;
  return (
    <fieldset className={className}>
      <legend className={hideLegend ? "sr-only" : "mb-1.5 text-xs font-medium uppercase tracking-wide text-muted-foreground"}>{legend}</legend>
      <div className="flex gap-1 rounded-lg border border-border bg-background p-1">
        {options.map((option) => {
          const on = option.value === value;
          return (
            <label key={option.value} className="group relative flex min-h-11 min-w-11 flex-1 cursor-pointer items-center justify-center px-2 lg:min-h-8 lg:min-w-8">
              <input type="radio" name={`${id}-choice`} value={option.value} checked={on} onChange={() => onChange(option.value)} className="peer sr-only" />
              {on && (
                <MotionSpan
                  layoutId={`${id}-pill`}
                  transition={reduced ? { duration: 0 } : { ease: "easeInOut", duration: 0.3 }}
                  className="absolute inset-0 rounded-md bg-primary"
                />
              )}
              <span className="pointer-events-none absolute inset-0 rounded-md peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-foreground" />
              <span className={cn("relative whitespace-nowrap text-sm transition-colors lg:text-xs duration-150 ease-out", on ? "font-medium text-white" : "text-muted-foreground group-hover:text-foreground")}>
                {option.label}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
