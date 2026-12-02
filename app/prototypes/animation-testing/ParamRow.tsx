"use client";

// One inspector row: a native range input. A gesture runs pointerdown → pointerup (anywhere), or first arrow keydown →
// keyup/blur, so held-key repeats count as one change. The other variant shows as a ghost tick and a badge.

import { useId, type KeyboardEvent } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { formatValue, type ParamRowDef } from "./registry";
import { focusRing, panelButton } from "./styles";
import type { VariantId } from "./types";

const STEP_KEYS = new Set(["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End"]);

export type OtherValue = { id: VariantId; value: number | undefined; missing: string };

type Props = {
  def: ParamRowDef;
  value: number;
  other: OtherValue | null;
  last: number | undefined;
  gestureActive: boolean;
  onBegin: () => void;
  onChange: (value: number) => void;
  onEnd: () => void;
  onFlip: () => void;
};

export function ParamRow({ def, value, other, last, gestureActive, onBegin, onChange, onEnd, onFlip }: Props) {
  const id = useId();
  const pct = (v: number) => (v - def.min) / (def.max - def.min);
  const showGhost = other?.value !== undefined && other.value !== value;

  const onPointerDown = () => {
    onBegin();
    window.addEventListener("pointerup", onEnd, { once: true });
    window.addEventListener("pointercancel", onEnd, { once: true });
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (STEP_KEYS.has(e.key) && !gestureActive) onBegin();
  };
  const onKeyUp = (e: KeyboardEvent) => {
    if (STEP_KEYS.has(e.key)) onEnd();
  };

  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-sm lg:text-xs">{def.label}</label>
        <div className="flex items-center gap-1.5">
          {other && (other.value === undefined
            ? <Badge>{other.id}: {other.missing}</Badge>
            : other.value !== value && <Badge>{other.id} {formatValue(other.value, def.unit)}</Badge>)}
          <output htmlFor={id} className="min-w-12 text-right text-sm tabular-nums lg:text-xs">{formatValue(value, def.unit)}</output>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          {showGhost && other?.value !== undefined && (
            <span
              aria-hidden
              className="pointer-events-none absolute top-1/2 h-4 w-0.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-muted-foreground/60"
              style={{ left: `calc(${pct(other.value)} * (100% - 1rem) + 0.5rem)` }}
            />
          )}
          <input
            id={id}
            type="range"
            min={def.min}
            max={def.max}
            step={def.step}
            value={value}
            onPointerDown={onPointerDown}
            onKeyDown={onKeyDown}
            onKeyUp={onKeyUp}
            onBlur={() => { if (gestureActive) onEnd(); }}
            onChange={(e) => onChange(Number(e.target.value))}
            className={cn("relative h-11 w-full cursor-pointer accent-primary lg:h-8", focusRing)}
          />
        </div>
        <Button
          onClick={onFlip}
          disabled={last === undefined}
          aria-label={last === undefined ? `Flip ${def.label}: no earlier value yet` : `Flip ${def.label} back to ${formatValue(last, def.unit)}`}
          className={cn(panelButton, focusRing, "min-w-11 shrink-0 px-2 text-xs! tabular-nums lg:min-w-8 lg:px-2")}
        >
          {last === undefined ? "Flip" : `↺ ${formatValue(last, def.unit)}`}
        </Button>
      </div>
    </div>
  );
}
