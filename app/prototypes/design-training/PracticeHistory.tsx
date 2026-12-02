"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { MODE_LABELS } from "./config";
import { DATASET } from "./data";
import { fundamentalsForMode } from "./match";
import { focusRing, label, panel, secondaryButton } from "./styles";
import type { DesignTraining } from "./useDesignTraining";
import { practiceStats } from "./weighting";

const dateFormat = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" });

export function PracticeHistory({ t }: { t: DesignTraining }) {
  const [confirming, setConfirming] = useState(false);
  const total = fundamentalsForMode(DATASET.fundamentals, t.mode).length;
  const rows = useMemo(() => {
    const stats = practiceStats(t.log, t.mode);
    return DATASET.fundamentals
      .flatMap((f) => {
        const stat = stats.get(f.id);
        return stat ? [{ id: f.id, name: f.name, ...stat }] : [];
      })
      .sort((a, b) => b.lastAt - a.lastAt);
  }, [t.log, t.mode]);

  return (
    <section aria-labelledby="dt-history" className={cn(panel, "p-5")}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="dt-history" className="text-base font-semibold">Practice history</h2>
        <p className="text-sm text-muted-foreground">
          {t.ready ? `${rows.length} of ${total} practiced in ${MODE_LABELS[t.mode]} mode` : " "}
        </p>
      </div>

      {t.ready && rows.length === 0 && (
        <p className="mt-3 text-sm text-muted-foreground">Mark a challenge complete and it shows up here. Practiced fundamentals come up less often until they&apos;re due again.</p>
      )}

      {rows.length > 0 && (
        <>
          <ul className="mt-3 divide-y divide-border text-sm">
            {rows.map((row) => (
              <li key={row.id} className="flex items-baseline justify-between gap-3 py-2">
                <span>{row.name}</span>
                <span className="shrink-0 text-muted-foreground">
                  {row.count}× · {dateFormat.format(row.lastAt)}
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {confirming ? (
              <>
                <span className={label}>Clear all history in both modes?</span>
                <Button onClick={() => { t.clearHistory(); setConfirming(false); }} className={focusRing}>Clear</Button>
                <Button onClick={() => setConfirming(false)} className={cn(secondaryButton, focusRing)}>Cancel</Button>
              </>
            ) : (
              <Button onClick={() => setConfirming(true)} className={cn(secondaryButton, focusRing)}>Clear history</Button>
            )}
          </div>
        </>
      )}
    </section>
  );
}
