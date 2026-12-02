"use client";

import { useMemo } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { exportJsx } from "./exportJsx";
import { focusRing, panel, secondaryButton } from "./styles";
import type { AnimationTesting } from "./useAnimationTesting";

export function ExportPanel({ t }: { t: AnimationTesting }) {
  const code = useMemo(() => exportJsx(t.editing), [t.editing]);
  return (
    <section aria-labelledby="export-title" className={cn(panel, "min-w-0 space-y-3 p-4")}>
      <div className="flex items-center justify-between gap-3">
        <h2 id="export-title" className="text-base font-semibold">
          Export{t.hasB && <span className="font-normal text-muted-foreground"> · variant {t.session.editTarget}</span>}
        </h2>
        <Button onClick={t.copyExport} className={cn(secondaryButton, focusRing)}>Copy</Button>
      </div>
      <pre className="max-h-80 overflow-auto rounded-lg bg-muted p-3 text-xs leading-relaxed"><code>{code}</code></pre>
      <p role="status" aria-live="polite" className="min-h-5 text-sm text-muted-foreground">{t.message}</p>
    </section>
  );
}
