"use client";

import { ChevronDown } from "lucide-react";
import { useId, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { DATASET } from "./data";
import { fundamentalsForMode } from "./match";
import { ModeToggle } from "./ModeToggle";
import { focusRing, label, secondaryButton } from "./styles";
import type { DesignTraining } from "./useDesignTraining";

const ANY = "";

export function ControlPanel({ t }: { t: DesignTraining }) {
  const selectId = useId();
  const options = useMemo(
    () => fundamentalsForMode(DATASET.fundamentals, t.mode).sort((a, b) => a.name.localeCompare(b.name)),
    [t.mode],
  );

  return (
    <section aria-label="Challenge controls" className="space-y-4">
      <ModeToggle value={t.mode} onChange={t.setMode} />

      <div>
        <label htmlFor={selectId} className={label}>Fundamental</label>
        <div className="relative mt-1.5">
          <select
            id={selectId}
            value={t.lockedId ?? ANY}
            onChange={(e) => t.setLock(e.target.value === ANY ? null : e.target.value)}
            disabled={!t.ready}
            className={cn("min-h-11 w-full cursor-pointer appearance-none rounded-lg border border-border bg-card pl-3 pr-10 text-base text-foreground disabled:opacity-50 sm:text-sm", focusRing)}
          >
            <option value={ANY}>Any fundamental</option>
            {options.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
          </select>
          <ChevronDown aria-hidden className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        </div>
        <p className="mt-1.5 text-xs text-muted-foreground">Any draws the ones you&apos;ve practiced least recently first. Pick one to lock it.</p>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Button onClick={t.generate} disabled={!t.ready} className={focusRing}>Generate</Button>
        <Button onClick={t.reset} disabled={!t.ready} className={cn(secondaryButton, focusRing)}>Reset</Button>
      </div>
    </section>
  );
}
