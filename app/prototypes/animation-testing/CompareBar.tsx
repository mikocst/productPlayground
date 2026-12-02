"use client";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { focusRing, secondaryButton } from "./styles";
import type { AnimationTesting } from "./useAnimationTesting";

/** One variant: Duplicate as B. Two: keep one and go back to a single variant. */
export function CompareBar({ t }: { t: AnimationTesting }) {
  if (!t.hasB) {
    return (
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">Duplicate to compare two versions side by side.</p>
        <Button onClick={t.duplicate} className={cn(secondaryButton, focusRing, "shrink-0")}>Duplicate as B</Button>
      </div>
    );
  }
  return (
    <div className="flex items-center justify-between gap-3">
      <p className="text-sm text-muted-foreground">Select a card to edit it.</p>
      <div className="flex shrink-0 gap-2">
        <Button onClick={() => t.keep("A")} className={cn(secondaryButton, focusRing)}>Keep A</Button>
        <Button onClick={() => t.keep("B")} className={cn(secondaryButton, focusRing)}>Keep B</Button>
      </div>
    </div>
  );
}
