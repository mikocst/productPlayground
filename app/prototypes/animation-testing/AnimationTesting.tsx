"use client";

import { Chat } from "./Chat";
import { CompareBar } from "./CompareBar";
import { ExportPanel } from "./ExportPanel";
import { Inspector } from "./Inspector";
import { PlaybackBar } from "./PlaybackBar";
import { Stage } from "./Stage";
import { useAnimationTesting } from "./useAnimationTesting";

export function AnimationTesting() {
  const t = useAnimationTesting();
  return (
    <main className="mx-auto max-w-2xl space-y-6 px-4 py-8 sm:px-5 lg:max-w-5xl">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Animation Testing</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Tune one animation, duplicate it to compare two versions side by side, and keep the one that feels right.
        </p>
      </header>

      {/* Mobile: a flex column, so the sticky stage stays pinned while the inspector scrolls under it.
          lg: stage column beside the inspector; the stage sticks within its stretched column. */}
      <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-6">
        <div className="contents lg:block lg:space-y-3">
          <CompareBar t={t} />
          <div className="sticky top-0 z-10 -mx-4 space-y-2 bg-background px-4 pb-3 pt-2 sm:-mx-5 sm:px-5 lg:top-6 lg:mx-0 lg:px-0 lg:pb-0">
            <Stage t={t} />
            <PlaybackBar t={t} />
          </div>
        </div>
        <Inspector t={t} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
        <ExportPanel t={t} />
        <Chat t={t} />
      </div>
    </main>
  );
}
