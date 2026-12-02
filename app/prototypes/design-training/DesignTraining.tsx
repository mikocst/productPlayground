"use client";

import { ChallengeCardView } from "./ChallengeCardView";
import { ControlPanel } from "./ControlPanel";
import { PracticeHistory } from "./PracticeHistory";
import { useDesignTraining } from "./useDesignTraining";

export function DesignTraining() {
  const t = useDesignTraining();
  return (
    <main className="mx-auto max-w-2xl space-y-6 px-4 py-8 sm:px-5">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Design Training</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          A constrained design or strategy challenge: one fundamental, a domain, a persona, an edge case and one thing you can&apos;t use.
        </p>
      </header>

      {/* Controls sit beside the card from sm up; on mobile they stack above it. */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-[minmax(0,1fr)_13rem]">
        <div className="sm:order-2"><ControlPanel t={t} /></div>
        <div className="space-y-2 sm:order-1">
          <ChallengeCardView t={t} />
          <p role="status" aria-live="polite" className="min-h-5 text-sm text-muted-foreground">{t.message}</p>
        </div>
      </div>

      <PracticeHistory t={t} />
    </main>
  );
}
