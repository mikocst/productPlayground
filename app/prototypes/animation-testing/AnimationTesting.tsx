"use client";

// A full-height tool shell, like a design tool rather than a document page:
//   lg+:    header / [canvas + chat drawer] | right panel (fixed width, scrolls on its own)
//   mobile: header / canvas / panel (fills the rest and scrolls) / chat drawer
// The canvas column uses `contents` below lg so the chat drawer can be ordered after the panel there.

import { cn } from "@/lib/utils";
import { ChatDrawer } from "./ChatDrawer";
import { CompareBar } from "./CompareBar";
import { Inspector } from "./Inspector";
import { PlaybackBar } from "./PlaybackBar";
import { Segmented } from "./Segmented";
import { Stage } from "./Stage";
import { useAnimationTesting } from "./useAnimationTesting";
import type { PlayMode } from "./usePlayback";

const MODES: { value: PlayMode; label: string }[] = [
  { value: "preview", label: "Preview" },
  { value: "live", label: "Live" },
];

export function AnimationTesting() {
  const t = useAnimationTesting();
  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-background">
      <header className="flex min-h-14 shrink-0 items-center gap-3 border-b border-border px-4 lg:min-h-12">
        {/* The title gives way to the mode switch on narrow screens; it stays the page's h1 for screen readers. */}
        <h1 className="sr-only truncate text-sm font-semibold sm:not-sr-only">Animation Testing</h1>
        <Segmented legend="Mode" hideLegend value={t.playback.mode} options={MODES} onChange={t.playback.setMode} className="shrink-0" />
        <div className="ml-auto"><CompareBar t={t} /></div>
      </header>

      <main className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <div className="contents lg:flex lg:min-w-0 lg:flex-1 lg:flex-col">
          <section aria-label="Canvas" className="order-1 shrink-0 bg-muted px-4 py-3 lg:flex lg:min-h-0 lg:flex-1 lg:items-center-safe lg:overflow-auto lg:px-8 lg:py-6">
            <div className="mx-auto w-full max-w-3xl space-y-2 lg:space-y-3">
              <Stage t={t} />
              <PlaybackBar t={t} />
            </div>
          </section>
          <ChatDrawer t={t} className="order-3 shrink-0" />
        </div>

        <aside aria-label="Inspector" className={cn("relative order-2 min-h-0 flex-1 overflow-y-auto overscroll-contain border-t border-border bg-card lg:w-80 lg:flex-none lg:border-l lg:border-t-0", t.chatOpen && "max-lg:hidden")}>
          <Inspector t={t} />
        </aside>
      </main>
    </div>
  );
}
