"use client";

// The one composite row: it owns <state>.transition. Choosing Spring swaps the transition's shape (see transition.ts).

import { ChevronDown } from "lucide-react";
import { useId } from "react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { EASE_LABELS } from "./config";
import { focusRing, select } from "./styles";
import { EASE_NAMES, type EaseChoice, type VariantId } from "./types";

const CHOICES: readonly EaseChoice[] = [...EASE_NAMES, "spring"];

export function EaseRow({ value, other, onChange }: { value: EaseChoice; other: { id: VariantId; value: EaseChoice | null } | null; onChange: (choice: EaseChoice) => void }) {
  const id = useId();
  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-sm lg:text-xs">Ease</label>
        {other && other.value !== value && <Badge>{other.id}: {other.value ? EASE_LABELS[other.value] : "none"}</Badge>}
      </div>
      <div className="relative mt-1">
        <select
          id={id}
          value={value}
          onChange={(e) => {
            const choice = CHOICES.find((c) => c === e.target.value);
            if (choice) onChange(choice);
          }}
          className={cn(select, focusRing)}
        >
          {CHOICES.map((c) => <option key={c} value={c}>{EASE_LABELS[c]}</option>)}
        </select>
        <ChevronDown aria-hidden className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      </div>
    </div>
  );
}
