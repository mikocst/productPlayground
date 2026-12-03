"use client";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { focusRing, panelButton } from "./styles";
import type { AnimationTesting } from "./useAnimationTesting";

/** Header actions. One variant: Duplicate as B. Two: keep one and go back to a single variant. */
export function CompareBar({ t }: { t: AnimationTesting }) {
  if (!t.hasB) {
    return <Button onClick={t.duplicate} className={cn(panelButton, focusRing, "shrink-0")}>Duplicate as B</Button>;
  }
  return (
    <div className="flex shrink-0 gap-2">
      <Button onClick={() => t.keep("A")} className={cn(panelButton, focusRing)}>Keep A</Button>
      <Button onClick={() => t.keep("B")} className={cn(panelButton, focusRing)}>Keep B</Button>
    </div>
  );
}
