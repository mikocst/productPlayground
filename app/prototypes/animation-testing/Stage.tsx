"use client";

import { StageCell } from "./StageCell";
import type { AnimationTesting } from "./useAnimationTesting";

/** One cell, or A and B side by side; the side-by-side layout holds at 375px so the sticky stage stays short. */
export function Stage({ t }: { t: AnimationTesting }) {
  const { A, B } = t.session.variants;
  const { token, speed, progress } = t.playback;
  const shared = { state: t.session.activeState, token, speed, progress, compare: B !== null };
  return (
    <div className={B ? "grid grid-cols-2 gap-2 lg:gap-3" : ""}>
      <StageCell id="A" variant={A} selected={t.session.editTarget === "A"} onSelect={() => t.setEditTarget("A")} {...shared} />
      {B && <StageCell id="B" variant={B} selected={t.session.editTarget === "B"} onSelect={() => t.setEditTarget("B")} {...shared} />}
      {B && <p className="col-span-2 text-xs text-muted-foreground">Select a card to edit it.</p>}
    </div>
  );
}
